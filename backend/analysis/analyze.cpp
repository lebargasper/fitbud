#include "analyze.h"

// Analiza enega teka. Funkcija se kliče vzporedno iz več niti,
// zato ne sme spreminjati globalnih spremenljivk.
Result analyze(const Run& run) {
    Result result;
    result.durationSeconds = run.endTime - run.startTime;

    // jernej dalje :)

    return result;
}
