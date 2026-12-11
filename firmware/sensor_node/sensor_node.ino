// Pipistrello: Ultraschallmessung, OLED-Anzeigen und ESP-NOW-Sensorpakete.
// Grundlage: archivierter ESP-NOW-Sender V8 der gemeinsamen Diplomarbeit.
// SPDX-License-Identifier: MIT

#include <WiFi.h>
#include <esp_now.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <U8g2lib.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <atomic>

#if __has_include("peer_config.h")
#include "peer_config.h"
#else
constexpr uint8_t audioPeerAddress[6] = {};
#endif

// Pin-Definitionen
#define TRIG_PIN_1 19
#define ECHO_PIN_1 18
#define TRIG_PIN_2 26
#define ECHO_PIN_2 25
#define TRIG_PIN_3 12
#define ECHO_PIN_3 27
#define TRIG_PIN_4 17
#define ECHO_PIN_4 16
#define TRIG_PIN_5 32
#define ECHO_PIN_5 33
#define TEMP_SENSOR_PIN 14

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET    -1  // Reset pin (or -1 if sharing Arduino reset pin)
#define OLED_I2C_ADDR 0x3D  // I2C address for the display

// OLED Display mit I2C-Adresse 0x3C für Sensor-Daten
U8G2_SSD1306_128X64_NONAME_F_HW_I2C sensorOLED(U8G2_R0, /* reset=*/ U8X8_PIN_NONE, /* clock=*/ SCL, /* data=*/ SDA);

// Initialize the OLED display
Adafruit_SSD1306 batteryOLED(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);


// OneWire und DallasTemperature Objekte
OneWire oneWire(TEMP_SENSOR_PIN);
DallasTemperature sensors(&oneWire);

// Globale Variablen
int distances[5] = {0, 0, 0, 0, 0};
std::atomic<float> temperature{20.0f};
uint8_t minSensor = 0;
int16_t minDistance = 400;

// Battery monitoring variables
const int batteryAdcPin = 36;  // ADC Pin for battery voltage
const float maxBatteryVoltage = 4.2;  // Maximum battery voltage
const float minBatteryVoltage = 3.0;  // Minimum battery voltage
const float voltageDividerRatio = 1.995;  // Voltage divider ratio
const float calibrationFactor = 4.158 / 3.63;  // Calibration factor

const unsigned char bitmap_logo[] PROGMEM = {
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x1e, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x07, 0xe0, 0x00, 0x00, 0x00, 0x00, 0xff, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x07, 0xf8, 0x00, 0x00, 0x00, 0x03, 0xff, 0x80, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x0f, 0xfe, 0x00, 0x00, 0x00, 0x0f, 0xff, 0xc0, 0x00, 0x10, 0x00, 0x80, 0x00, 0x1f, 0xff,
	0x00, 0x00, 0x00, 0x1f, 0xff, 0xe0, 0x00, 0x10, 0x00, 0x80, 0x00, 0x3f, 0xff, 0xc0, 0x00, 0x00,
	0x7f, 0xff, 0xf0, 0x00, 0x38, 0x01, 0xc0, 0x00, 0xff, 0xff, 0xe0, 0x00, 0x01, 0xff, 0xff, 0xfc,
	0x00, 0x38, 0x01, 0xc0, 0x01, 0xff, 0xff, 0xf8, 0x00, 0x03, 0xff, 0xff, 0xfe, 0x00, 0x3c, 0x01,
	0xc0, 0x07, 0xff, 0xff, 0xfc, 0x00, 0x07, 0xff, 0xff, 0xff, 0xc0, 0x3d, 0xfb, 0xc0, 0x1f, 0xff,
	0xff, 0xfe, 0x00, 0x0f, 0xff, 0xff, 0xff, 0xff, 0x3f, 0xff, 0xc7, 0xff, 0xff, 0xff, 0xff, 0x00,
	0x1f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x80, 0x3f, 0xff, 0xff,
	0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xc0, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff,
	0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xe0, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
	0xff, 0xff, 0xff, 0xe0, 0x00, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xe0,
	0x00, 0x00, 0x3f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x80, 0x00, 0x00, 0x07,
	0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xfe, 0x00, 0x00, 0x00, 0x03, 0xff, 0xff, 0xff,
	0xff, 0xff, 0xff, 0xff, 0xff, 0xfc, 0x00, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
	0xff, 0xff, 0xf8, 0x00, 0x00, 0x00, 0x00, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xf0,
	0x00, 0x00, 0x00, 0x00, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xe0, 0x00, 0x00, 0x00,
	0x00, 0x3f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xc0, 0x00, 0x00, 0x00, 0x00, 0x1f, 0xff,
	0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x80, 0x00, 0x00, 0x00, 0x00, 0x1f, 0xff, 0xff, 0xff, 0xff,
	0xff, 0xff, 0xff, 0x80, 0x00, 0x00, 0x00, 0x00, 0x0f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x0f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x07, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xfe, 0x00, 0x00, 0x00, 0x00, 0x00, 0x07,
	0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xfc, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03, 0x00, 0x3f, 0xff,
	0xff, 0xff, 0x80, 0x0c, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x07, 0xff, 0xff, 0xfc, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0xff, 0xff, 0xf8, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x7f, 0xff, 0xe0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x3f, 0xff, 0xc0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x1f, 0xff, 0x80, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x0f, 0xff, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x07, 0xfe, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x07, 0xfc, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x03, 0xfc, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x01, 0xf8, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0xf0,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xf0, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xf0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x60, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x60, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x40, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
	0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
};

void setup() {
  Serial.begin(115200);
  sensorOLED.begin();
  sensorOLED.setFont(u8g2_font_helvR08_tr);

  // Initialize the OLED display
  if (!batteryOLED.begin(SSD1306_SWITCHCAPVCC, OLED_I2C_ADDR)) {
    Serial.println("Akku-OLED konnte nicht initialisiert werden.");
    return;
  }

  displayBitmap();

  WiFi.mode(WIFI_STA);
  if (esp_now_init() != ESP_OK) {
    Serial.println("Fehler bei ESP-NOW Initialisierung");
    return;
  }

  constexpr uint8_t unconfiguredAddress[6] = {};
  if (memcmp(audioPeerAddress, unconfiguredAddress, sizeof(audioPeerAddress)) == 0) {
    Serial.println("Empfängeradresse in peer_config.h eintragen.");
    return;
  }

  esp_now_peer_info_t peerInfo{};
  memcpy(peerInfo.peer_addr, audioPeerAddress, 6);
  peerInfo.channel = 0;
  peerInfo.encrypt = false;
  if (esp_now_add_peer(&peerInfo) != ESP_OK) {
    Serial.println("Fehler beim Hinzufügen des Peers");
    return;
  }

  pinMode(TRIG_PIN_1, OUTPUT);
  pinMode(ECHO_PIN_1, INPUT);
  pinMode(TRIG_PIN_2, OUTPUT);
  pinMode(ECHO_PIN_2, INPUT);
  pinMode(TRIG_PIN_3, OUTPUT);
  pinMode(ECHO_PIN_3, INPUT);
  pinMode(TRIG_PIN_4, OUTPUT);
  pinMode(ECHO_PIN_4, INPUT);
  pinMode(TRIG_PIN_5, OUTPUT);
  pinMode(ECHO_PIN_5, INPUT);

  pinMode(ECHO_PIN_3, INPUT_PULLDOWN);

  sensors.begin();

  testSensors();
  delay(500);//pause so that the greeting_pipistrello can finish playing
  sendTestData();

  float batteryVoltage = measureBatteryVoltage();
  sendBatteryData(static_cast<uint16_t>(getBatteryPercentage(batteryVoltage)));

  xTaskCreatePinnedToCore(MeasureAllTask, "MeasureAllTask", 10000, NULL, 1, NULL, 0);
  xTaskCreatePinnedToCore(TempTaskCode, "TempTaskCode", 10000, NULL, 1, NULL, 1);
}

void displayBitmap() {
  sensorOLED.clearBuffer();

  // Bitmap hinzufügen
  int16_t bitmapWidth = 100;  // Breite der Bitmap
  int16_t bitmapHeight = 54;  // Höhe der Bitmap
  int16_t bitmapX = (SCREEN_WIDTH - bitmapWidth) / 2; // Zentriert horizontal
  int16_t bitmapY = 0;  // Position oben

  sensorOLED.drawBitmap(bitmapX, bitmapY, (bitmapWidth + 7) / 8, bitmapHeight, bitmap_logo);
 // Text hinzufügen
  const char *line1 = "Pipistrello";

  int16_t line1Width = sensorOLED.getStrWidth(line1);

  int16_t xOffset1 = (SCREEN_WIDTH - line1Width) / 2; // Zentrierung für Zeile 1

  sensorOLED.setCursor(xOffset1, bitmapHeight + 10); // Text unterhalb der Bitmap
  sensorOLED.print(line1);

  sensorOLED.sendBuffer();
  delay(2000);
}

void testSensors() {
  int trigPins[5] = {TRIG_PIN_1, TRIG_PIN_2, TRIG_PIN_3, TRIG_PIN_4, TRIG_PIN_5};
  int echoPins[5] = {ECHO_PIN_1, ECHO_PIN_2, ECHO_PIN_3, ECHO_PIN_4, ECHO_PIN_5};

  for (int i = 0; i < 5; i++) {
    sensorOLED.clearBuffer();

    // Teste aktuellen Sensor
    measureDistance(trigPins[i], echoPins[i], i);
    char sensorMessage[20];
    if (distances[i] != -1) {
      sprintf(sensorMessage, "Sensor %d: OK", i + 1);
    } else {
      sprintf(sensorMessage, "Sensor %d: Fehler", i + 1);
    }

    // Anzeige auf dem Display
    int16_t textWidth = sensorOLED.getStrWidth(sensorMessage);
    int16_t xCenter = (SCREEN_WIDTH - textWidth) / 2;
    sensorOLED.setCursor(xCenter, SCREEN_HEIGHT / 2);
    sensorOLED.print(sensorMessage);

    sensorOLED.sendBuffer();
    delay(1000);  // 1 Sekunden Anzeige pro Sensor
  }

}

void displaySensorData() {
  sensorOLED.clearBuffer();

  // Definiere Startposition und Zeilenhöhe
  int16_t startY = 10;
  int16_t lineHeight = 9;  // Einheitlicher vertikaler Abstand
  int16_t xCenter = SCREEN_WIDTH / 4;  // Bildschirmmitte

  for (int i = 0; i < 5; i++) {
    char buffer[20];
    sprintf(buffer, "Sensor %d: %3d cm", i + 1, distances[i]); // Format mit fester Breite für Zahlen
    sensorOLED.setCursor(xCenter, startY + (i * lineHeight));
    sensorOLED.print(buffer);
  }

  // Temperaturanzeige unter den Sensorwerten
  char tempBuffer[20];
  sprintf(tempBuffer, "Temp.: %6.1f C", temperature.load());  // Feste Breite für Temperaturwert
  int16_t tempWidth = sensorOLED.getStrWidth(tempBuffer);
  sensorOLED.setCursor(xCenter, startY + (5 * lineHeight)); // Eine Zeile unter den Sensoren
  sensorOLED.print(tempBuffer);

  sensorOLED.sendBuffer();
}

void sendData() {
  uint8_t data[3];
  data[0] = minSensor;
  data[1] = minDistance & 0xFF;
  data[2] = (minDistance >> 8) & 0xFF;
  esp_now_send(audioPeerAddress, data, sizeof(data));
}

void sendTestData() {
  uint8_t data[10];

  for (int i = 0; i < 5; i++) {
    data[i * 2] = distances[i] & 0xFF;
    data[i * 2 + 1] = (distances[i] >> 8) & 0xFF;
  }
  esp_now_send(audioPeerAddress, data, sizeof(data));
}

void sendBatteryData(uint16_t batteryPercentage) {
    uint8_t Batterydata[2];
    Batterydata[0] = batteryPercentage & 0xFF;
    Batterydata[1] = (batteryPercentage >> 8) & 0xFF;
    esp_now_send(audioPeerAddress, Batterydata, sizeof(Batterydata));
}

void measureDistance(int trigPin, int echoPin, int index) {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  long duration = pulseIn(echoPin, HIGH, 30000);
  if (duration == 0) {
    distances[index] = -1;
  } else {
    float soundSpeed = 331.4f + 0.606f * temperature.load();
    distances[index] = (duration / 2.0) * (soundSpeed / 10000.0);
    if (distances[index] > 400 || distances[index] <= 0) {
      distances[index] = -1;
    }
  }
}

void updateMinDistance() {
  // Sensor-ID 0 meldet, dass in diesem Zyklus kein gültiges Echo vorlag.
  minSensor = 0;
  minDistance = 400;
  int minVal = 401;
  for (int i = 0; i < 5; i++) {
    if (distances[i] != -1 && distances[i] < minVal) {
      minDistance = distances[i];
      minSensor = i + 1;
      minVal = distances[i];
    }
  }
  sendData();
}

void TempTaskCode(void *pvParameters) {
  while (true) {
    sensors.requestTemperatures();
    const float reading = sensors.getTempCByIndex(0);
    temperature.store(reading == DEVICE_DISCONNECTED_C ? 20.0f : reading);
    vTaskDelay(pdMS_TO_TICKS(1000)); // Update alle 1 Sekunde
  }
}

void MeasureAllTask(void *pvParameters) {
  uint32_t lastBatteryUpdate = millis();
  displayBatteryStatus();
  while (true) {
    measureDistance(TRIG_PIN_1, ECHO_PIN_1, 0);
    measureDistance(TRIG_PIN_2, ECHO_PIN_2, 1);
    measureDistance(TRIG_PIN_3, ECHO_PIN_3, 2);
    measureDistance(TRIG_PIN_4, ECHO_PIN_4, 3);
    measureDistance(TRIG_PIN_5, ECHO_PIN_5, 4);
    updateMinDistance();
    displaySensorData();
    if (millis() - lastBatteryUpdate >= 60000) {
      displayBatteryStatus();
      lastBatteryUpdate = millis();
    }
    vTaskDelay(pdMS_TO_TICKS(500));
  }
}

// Function to calculate battery percentage
float getBatteryPercentage(float voltage) {
    if (voltage >= maxBatteryVoltage) return 100.0;
    if (voltage <= minBatteryVoltage) return 0.0;
    return ((voltage - minBatteryVoltage) / (maxBatteryVoltage - minBatteryVoltage)) * 100.0;
}

// Function to measure battery voltage
float measureBatteryVoltage() {
    int adcValue = analogRead(batteryAdcPin);
    float voltage = (adcValue / 4095.0) * 3.3 * voltageDividerRatio * calibrationFactor;
    return voltage;
}

// Function to display battery status with progress bar
void displayBatteryStatus() {
    float batteryVoltage = measureBatteryVoltage();
    float batteryPercentage = getBatteryPercentage(batteryVoltage);

    batteryOLED.clearDisplay();
    batteryOLED.setTextSize(1);
    batteryOLED.setTextColor(SSD1306_WHITE);
    batteryOLED.setCursor(0, 10);

    batteryOLED.print("Voltage: ");
    batteryOLED.print(batteryVoltage, 2);
    batteryOLED.print(" V");

    batteryOLED.setCursor(0, 25);
    batteryOLED.print("Capacity: ");
    batteryOLED.print(batteryPercentage, 1);
    batteryOLED.print(" %");

    // Battery bar indicator
    int filledBars = round(batteryPercentage / 10);  // Calculate filled segments (0-10)
    int barX = 10, barY = 40, barWidth = 100, barHeight = 12;  // Bar position and size

    batteryOLED.drawRect(barX, barY, barWidth, barHeight, SSD1306_WHITE);  // Draw outer frame

    // Draw filled segments inside the bar
    for (int i = 0; i < filledBars; i++) {
        batteryOLED.fillRect(barX + (i * (barWidth / 10)), barY, barWidth / 10 - 2, barHeight, SSD1306_WHITE);
    }

    batteryOLED.display();  // Send to display
}

void loop() {
}
