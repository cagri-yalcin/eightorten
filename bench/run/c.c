/* glibc: inet_aton, inet_pton and getaddrinfo */
#include <arpa/inet.h>
#include <netdb.h>
#include <stdio.h>
#include <string.h>

static void put(int ok, struct in_addr a, const char *end) { printf("%s%s", ok ? inet_ntoa(a) : "-", end); }

int main(void) {
  char line[512];
  while (fgets(line, sizeof line, stdin)) {
    line[strcspn(line, "\n")] = 0;
    struct in_addr a = {0};
    int ok = inet_aton(line, &a);
    put(ok, a, "\t");
    ok = inet_pton(AF_INET, line, &a) == 1;
    put(ok, a, "\t");
    struct addrinfo hints = {.ai_family = AF_INET, .ai_flags = AI_NUMERICHOST}, *found;
    ok = *line && !getaddrinfo(line, 0, &hints, &found);
    if (ok) a = ((struct sockaddr_in *)found->ai_addr)->sin_addr;
    put(ok, a, "\n");
  }
}
