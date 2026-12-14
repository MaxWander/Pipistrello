// Pipistrello Simulation Lab | ESP32-S3, USB serial, 115200 baud
// S,seq,left,halfLeft,front,halfRight,right\n -> R,seq,id,cm\n
// The PC simulates the echoes. This sketch runs only the selection logic.
#include <Arduino.h>

constexpr unsigned kMaxDistance = 400;
constexpr unsigned kSensorCount = 5;

// Require decimal digits only. Check bounds BEFORE each multiplication.
bool readNumber(const char *&p, unsigned limit, unsigned &number) {
  if (*p < '0' || *p > '9') return false;
  number = 0;
  do {
    const unsigned digit = *p - '0';
    if (number > (limit - digit) / 10u) return false;
    number = number * 10u + digit;
    ++p;
  } while (*p >= '0' && *p <= '9');
  return true;
}

void processFrame(const char *p) {
  if (*p++ != 'S' || *p++ != ',') return;
  unsigned sequence = 0;
  if (!readNumber(p, 65535u, sequence)) return;

  // Reset on every frame, including after a complete loss of echoes.
  unsigned winner = 0;
  int bestCm = -1;
  for (unsigned id = 1; id <= kSensorCount; ++id) {
    if (*p++ != ',') return;
    if (*p == '-' && p[1] == '1') {
      p += 2;
      continue;
    }
    unsigned cm = 0;
    if (!readNumber(p, kMaxDistance, cm) || cm == 0) return;
    // Strict < keeps the lower sensor ID when two distances are equal.
    if (winner == 0 || static_cast<int>(cm) < bestCm) {
      winner = id;
      bestCm = static_cast<int>(cm);
    }
  }
  if (*p != '\0') return;
  Serial.printf("R,%u,%u,%d\n", sequence, winner, bestCm);
}

void ingest(int byteValue) {
  static char frame[64];
  static size_t length = 0;
  static bool discard = false;
  if (byteValue == '\n') {
    if (!discard) {
      if (length && frame[length - 1] == '\r') --length;
      frame[length] = '\0';
      processFrame(frame);
    }
    length = 0;
    discard = false;
    return;
  }
  if (discard) return;
  // Ignore the ENTIRE bad line, so a valid-looking suffix cannot be parsed.
  if (length == sizeof(frame) - 1 || byteValue <= 0 || byteValue > 127) {
    discard = true;
    return;
  }
  frame[length++] = static_cast<char>(byteValue);
}
void setup() {
  Serial.begin(115200);
}

void loop() {
  while (Serial.available() > 0) {
    const int value = Serial.read();
    if (value >= 0) ingest(value);
  }
  delay(1);
}
