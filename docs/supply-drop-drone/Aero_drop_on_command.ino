// Aero drop on command
// The drop sequence from the original sketch (both servos out to 135 deg,
// hold 5 s, back in to 45 deg), but it now waits for MATLAB instead of
// running once at power-on.
//
// MATLAB talks to it over the USB cable (9600 baud), one word per line:
//   MATLAB sends "DROP"  -> Arduino replies "DROPPING", runs the drop, then "DONE"
//   MATLAB sends "PING"  -> Arduino replies "READY"
// On power-up (and whenever MATLAB opens the port, which resets the board)
// it moves both servos IN and prints "READY".

#include <Servo.h>

Servo servo1;
Servo servo2;

const int OUT_ANGLE = 135;             // servos out: release the payload
const int IN_ANGLE  = 45;              // servos in: holding the payload
const unsigned long HOLD_MS = 5000;    // how long the servos stay out (ms)

void setup() {
  Serial.begin(9600);

  servo1.attach(9);
  servo2.attach(10);

  // Start closed, so nothing drops when the board powers up or resets
  servo1.write(IN_ANGLE);
  servo2.write(IN_ANGLE);

  Serial.println("READY");
}

void loop() {
  if (Serial.available() > 0) {
    String command = Serial.readStringUntil('\n');
    command.trim();                    // remove spaces and line endings

    if (command == "DROP") {
      Serial.println("DROPPING");
      drop();
      Serial.println("DONE");
    } else if (command == "PING") {
      Serial.println("READY");
    }
  }
}

void drop() {
  // Move both servos out
  servo1.write(OUT_ANGLE);
  servo2.write(OUT_ANGLE);

  // Hold for 5 seconds
  delay(HOLD_MS);

  // Move both servos back in
  servo1.write(IN_ANGLE);
  servo2.write(IN_ANGLE);
}
