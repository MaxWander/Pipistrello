#pragma once
// Only used for a desktop replay of the exact sketch with redirected stdin/stdout.
#include <cstdio>
#include <cstddef>
struct TestPort {
  void begin(unsigned) {}
  int available() { return std::feof(stdin) ? 0 : 1; }
  int read() { return std::getchar(); }
  template<class... T>
  void printf(const char *fmt, T... args) { std::printf(fmt,args...); }
};
static TestPort Serial;
inline void delay(unsigned) {}
