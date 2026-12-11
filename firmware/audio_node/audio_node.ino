// Pipistrello: ESP-NOW-Empfang und Ausgabe richtungsabhängiger WAV-Dateien.
// Grundlage: archivierter ESP-NOW-Empfänger V5 der gemeinsamen Diplomarbeit.
// SPDX-License-Identifier: MIT

#include <WiFi.h>
#include <esp_now.h>
#include <SD_MMC.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>
#include "AudioTools.h"
#include "AudioTools/AudioCodecs/CodecWAV.h"
#include "AudioTools/AudioLibs/AudioBoardStream.h"

constexpr const char *directionFiles[] = {
  "/binaural_ele0_azi300.wav", "/binaural_ele0_azi330.wav",
  "/binaural_ele0_azi0.wav", "/binaural_ele0_azi30.wav",
  "/binaural_ele0_azi60.wav"
};
constexpr const char *sensorNumberFiles[] = {
  "/One.wav", "/Two.wav", "/Three.wav", "/Four.wav", "/Five.wav"
};
constexpr int sensorCount = sizeof(directionFiles) / sizeof(directionFiles[0]);
constexpr uint16_t maxDistanceCm = 400;

struct ReceivedPacket {
  uint8_t bytes[10];
  int length;
};

QueueHandle_t obstacleQueue;
QueueHandle_t statusQueue;
AudioBoardStream audioOutput(AudioKitEs8388V1);
WAVDecoder wavDecoder;
EncodedAudioStream decodedAudio(&audioOutput, &wavDecoder);
bool ready = false;

uint16_t readLittleEndian(const uint8_t *bytes) {
  return static_cast<uint16_t>(bytes[0]) |
         (static_cast<uint16_t>(bytes[1]) << 8);
}

void onDataReceived(const esp_now_recv_info_t *, const uint8_t *data, int length) {
  if (length != 2 && length != 3 && length != 10) return;

  ReceivedPacket packet{};
  packet.length = length;
  memcpy(packet.bytes, data, length);

  // Das WLAN-Callback übergibt Daten. SD-Zugriffe und Wiedergabe laufen in loop().
  if (length == 3) {
    xQueueOverwrite(obstacleQueue, &packet);
  } else {
    xQueueSend(statusQueue, &packet, 0);
  }
}

void playFile(const char *filename, float volume) {
  File audioFile = SD_MMC.open(filename);
  if (!audioFile) {
    Serial.printf("WAV-Datei fehlt: %s\n", filename);
    return;
  }
  audioOutput.setVolume(volume);
  decodedAudio.begin();
  StreamCopy copier(decodedAudio, audioFile);
  while (audioFile.available() && copier.copy() > 0) {}
  decodedAudio.end();
  audioFile.close();
}

void playSensorStatus(const uint8_t *bytes) {
  bool missingSensor = false;
  for (int i = 0; i < sensorCount; ++i) {
    if (readLittleEndian(bytes + i * 2) != 0xFFFF) continue;
    if (!missingSensor) playFile("/Attention.wav", 0.4f);
    missingSensor = true;
    playFile(sensorNumberFiles[i], 0.4f);
  }
  playFile(missingSensor ? "/Please_check.wav" : "/All_connected.wav", 0.4f);
}

const char *batteryFile(uint16_t percentage) {
  if (percentage >= 80) return "/battery_full.wav";
  if (percentage >= 60) return "/battery_high.wav";
  if (percentage >= 40) return "/battery_medium.wav";
  if (percentage >= 20) return "/battery_low.wav";
  return "/battery_critical.wav";
}

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  Serial.printf("ESP-NOW-Adresse des Audio-Boards: %s\n", WiFi.macAddress().c_str());

  auto config = audioOutput.defaultConfig(TX_MODE);
  config.sd_active = false;
  if (!audioOutput.begin(config) || !SD_MMC.begin("/sdcard", false)) {
    Serial.println("Audio-Board oder SD-Karte konnte nicht initialisiert werden.");
    return;
  }
  obstacleQueue = xQueueCreate(1, sizeof(ReceivedPacket));
  statusQueue = xQueueCreate(4, sizeof(ReceivedPacket));
  if (!obstacleQueue || !statusQueue || esp_now_init() != ESP_OK ||
      esp_now_register_recv_cb(onDataReceived) != ESP_OK) {
    Serial.println("ESP-NOW-Empfang konnte nicht initialisiert werden.");
    return;
  }
  playFile("/greeting_pipistrello.wav", 0.3f);
  playFile("/sensorcheck_starting.wav", 0.4f);
  ready = true;
}

void loop() {
  if (!ready) {
    delay(100);
    return;
  }

  ReceivedPacket packet;
  if (xQueueReceive(statusQueue, &packet, 0) == pdTRUE) {
    if (packet.length == 10) {
      playSensorStatus(packet.bytes);
    } else {
      playFile(batteryFile(readLittleEndian(packet.bytes)), 0.4f);
    }
    return;
  }

  if (xQueueReceive(obstacleQueue, &packet, pdMS_TO_TICKS(20)) == pdTRUE) {
    const uint8_t sensorId = packet.bytes[0];
    if (sensorId < 1 || sensorId > sensorCount) return;
    const uint16_t distance = min(readLittleEndian(packet.bytes + 1), maxDistanceCm);
    const float volume = 1.0f - static_cast<float>(distance) / maxDistanceCm;
    playFile(directionFiles[sensorId - 1], volume);
    delay(1000);
  }
}
