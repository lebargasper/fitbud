// Porazdeljena (MPI) in paralelna (OpenMP) analiza tekov.
#include <mpi.h>
#include <omp.h>

#include <algorithm>
#include <cmath>
#include <iostream>
#include <nlohmann/json.hpp>
#include <string>
#include <vector>

#include "analyze.h"

using json = nlohmann::json;

struct RunInfo {
    double startTime, endTime, pointCount;
};

int main(int argc, char** argv) {
    MPI_Init(&argc, &argv);

    int rank, size;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    MPI_Datatype triple;
    MPI_Type_contiguous(3, MPI_DOUBLE, &triple);
    MPI_Type_commit(&triple);

    // branje podatkov in dolocanje, kdo dobi koliko
    std::vector<RunInfo> allInfos;
    std::vector<Point> allPoints;
    std::vector<int> runCounts(size, 0), pointCounts(size, 0);
    std::vector<int> runDispls(size, 0), pointDispls(size, 0);

    if (rank == 0) {
        try {
            const json input = json::parse(std::cin);
            for (const auto& run : input.at("runs")) {
                allInfos.push_back({run.at("startTime"), run.at("endTime"),
                                    static_cast<double>(run.at("points").size())});
                for (const auto& p : run.at("points")) {
                    allPoints.push_back({p.at("lat"), p.at("lng"), p.at("timestamp")});
                }
            }
        } catch (const std::exception& e) {
            std::cerr << "Invalid input: " << e.what() << std::endl;
            MPI_Abort(MPI_COMM_WORLD, 1);
        }

        // vsak proces dobi enako stevilo tekov
        for (size_t i = 0; i < allInfos.size(); ++i) {
            const int owner = static_cast<int>(i * size / allInfos.size());
            runCounts[owner] += 1;
            pointCounts[owner] += static_cast<int>(allInfos[i].pointCount);
        }

        // kje v seznamu se začne del posameznega procesa
        for (int i = 1; i < size; ++i) {
            runDispls[i] = runDispls[i - 1] + runCounts[i - 1];
            pointDispls[i] = pointDispls[i - 1] + pointCounts[i - 1];
        }
    }

    // razdelitev podatkov 
    int runCount = 0, pointCount = 0;
    MPI_Scatter(runCounts.data(), 1, MPI_INT, &runCount, 1, MPI_INT, 0, MPI_COMM_WORLD);
    MPI_Scatter(pointCounts.data(), 1, MPI_INT, &pointCount, 1, MPI_INT, 0, MPI_COMM_WORLD);

    // pripravi prostor za teke in tocke in jih poslje
    std::vector<RunInfo> infos(runCount);
    std::vector<Point> points(pointCount);
    MPI_Scatterv(allInfos.data(), runCounts.data(), runDispls.data(), triple,
                 infos.data(), runCount, triple, 0, MPI_COMM_WORLD);
    MPI_Scatterv(allPoints.data(), pointCounts.data(), pointDispls.data(), triple,
                 points.data(), pointCount, triple, 0, MPI_COMM_WORLD);

    std::cerr << "rank " + std::to_string(rank) + ": " + std::to_string(runCount) +
                     " tekov, " + std::to_string(pointCount) + " tock, " +
                     std::to_string(omp_get_max_threads()) + " niti\n";

    // tocke, ki pripadajo enemu teku damo skupaj
    std::vector<Run> runs;
    auto next = points.begin();
    for (const RunInfo& info : infos) {
        const auto end = next + static_cast<int>(info.pointCount);
        runs.push_back({info.startTime, info.endTime, {next, end}});
        next = end;
    }

    // obdelava tekov OpenMP
    std::vector<Result> results(runs.size());
#pragma omp parallel for schedule(dynamic)
    for (int i = 0; i < static_cast<int>(runs.size()); ++i) {
        results[i] = analyze(runs[i]);
    }

    // zdruzevanje lokalnih rezultatov
    Result local;
    for (const Result& r : results) {
        local.distanceMeters += r.distanceMeters;
        local.durationSeconds += r.durationSeconds;
        local.maxSpeedKmh = std::max(local.maxSpeedKmh, r.maxSpeedKmh);
        local.bestKmSeconds = std::min(local.bestKmSeconds, r.bestKmSeconds);
    }

    // zdruzevanje rezultatov vseh procesov na ranku 0
    double distance = 0, duration = 0, maxSpeed = 0, bestKm = 0;
    MPI_Reduce(&local.distanceMeters, &distance, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);
    MPI_Reduce(&local.durationSeconds, &duration, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);
    MPI_Reduce(&local.maxSpeedKmh, &maxSpeed, 1, MPI_DOUBLE, MPI_MAX, 0, MPI_COMM_WORLD);
    MPI_Reduce(&local.bestKmSeconds, &bestKm, 1, MPI_DOUBLE, MPI_MIN, 0, MPI_COMM_WORLD);

    if (rank == 0) {
        json output = {{"distanceMeters", distance},
                       {"durationSeconds", duration},
                       {"maxSpeedKmh", maxSpeed},
                       {"bestKmSeconds", nullptr}};
        if (std::isfinite(bestKm)) output["bestKmSeconds"] = bestKm;
        std::cout << output.dump() << std::endl;
    }

    MPI_Type_free(&triple);
    MPI_Finalize();
}
