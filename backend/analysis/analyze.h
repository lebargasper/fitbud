#pragma once

#include <limits>
#include <vector>

struct Point {
    double lat, lng, timestamp;
};

struct Run {
    double startTime, endTime;
    std::vector<Point> points;
};

struct Result {
    double distanceMeters = 0;
    double durationSeconds = 0;
    double maxSpeedKmh = 0;
    double bestKmSeconds = std::numeric_limits<double>::infinity();
};

Result analyze(const Run& run);
