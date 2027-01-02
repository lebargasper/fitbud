#include "analyze.h"
#include <algorithm>
#include <cmath>

namespace {
double distanceMeters(const Point& a, const Point& b) {
    constexpr double rad = 3.141592653589793 / 180;
    double x = std::sin((b.lat - a.lat) * rad / 2);
    double y = std::sin((b.lng - a.lng) * rad / 2);
    double h = x*x + std::cos(a.lat*rad) * std::cos(b.lat*rad) * y*y;
    return 12742000 * std::asin(std::sqrt(std::clamp(h, 0.0, 1.0)));
}

// Pri enakomerni hitrosti med vzorcema ima najhitrejši kilometer
// začetek ali konec na vzorcu. Drugo mejo interpoliramo znotraj odseka.
double bestKm(const std::vector<Point>& points, const std::vector<double>& d, int step) {
    double best = std::numeric_limits<double>::infinity();
    int n = static_cast<int>(points.size());
    int first = step > 0 ? 0 : n - 1;
    int left = first;
    for (int i = first; i >= 0 && i < n; i += step) {
        if (std::abs(d[i] - d[first]) < 1000) continue;
        while (std::abs(d[i] - d[left + step]) >= 1000) left += step;
        int next = left + step;
        double fraction = (std::abs(d[i] - d[left]) - 1000) / std::abs(d[next] - d[left]);
        double time = points[left].timestamp + fraction * (points[next].timestamp - points[left].timestamp);
        best = std::min(best, std::abs(points[i].timestamp - time));
    }
    return best;
}
}

// Analiza enega teka. Funkcija se kliče vzporedno iz več niti,
// zato ne sme spreminjati globalnih spremenljivk.
Result analyze(const Run& run) {
    Result result;
    result.durationSeconds = run.endTime - run.startTime;

    std::vector<double> distances(run.points.size(), 0);
    for (size_t i = 1; i < run.points.size(); ++i) {
        const auto& a = run.points[i - 1];
        const auto& b = run.points[i];
        double seconds = b.timestamp - a.timestamp;
        if (seconds > 0) {
            double meters = distanceMeters(a, b);
            result.distanceMeters += meters;
            result.maxSpeedKmh = std::max(result.maxSpeedKmh, meters * 3.6 / seconds);
        }
        distances[i] = result.distanceMeters;
    }
    if (result.distanceMeters >= 1000) {
        result.bestKmSeconds = std::min(bestKm(run.points, distances, 1),
                                        bestKm(run.points, distances, -1));
    }

    return result;
}
