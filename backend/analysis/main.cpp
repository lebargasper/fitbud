#include <mpi.h>
#include <omp.h>
#include <algorithm>
#include <cmath>
#include <iostream>
#include <string>
#include <vector>
#include <nlohmann/json.hpp>
#include "analyze.h"
using namespace std;

struct GPSPoint {
    int runId;
    double lat, lng, timestamp, startTime, endTime;
};

int main(int argc, char** argv) {
    MPI_Init(&argc, &argv);
    int rank, size;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    MPI_Datatype MPI_POINT;
    MPI_Type_contiguous(sizeof(GPSPoint), MPI_BYTE, &MPI_POINT);
    MPI_Type_commit(&MPI_POINT);

    vector<GPSPoint> all;
    vector<int> counts(size), displs(size);
    if (rank == 0) {
        try {
            // vsak tek je seznam: [id, startTime, endTime, [[lat, lng, timestamp], ...]]
            auto teki = nlohmann::json::parse(cin);
            for (int p = 0; p < size; p++) {
                displs[p] = (int)all.size();
                for (int i = p; i < (int)teki.size(); i += size) {
                    double start = teki[i].at(1);
                    double end = teki[i].at(2);
                    auto& tocke = teki[i].at(3);
                    for (auto& t : tocke)
                        all.push_back({i, t.at(0), t.at(1), t.at(2), start, end});
                    if (tocke.empty())
                        all.push_back({i, NAN, NAN, 0, start, end});
                }
                counts[p] = (int)all.size() - displs[p];
            }
        } catch (const exception& e) {
            cerr << "Napacen vhod: " << e.what() << endl;
            MPI_Abort(MPI_COMM_WORLD, 1);
        }
    }

    // vsak dobi najprej stevilo tock, nato svoje tocke
    int n;
    MPI_Scatter(counts.data(), 1, MPI_INT, &n, 1, MPI_INT, 0, MPI_COMM_WORLD);
    vector<GPSPoint> local(n);
    MPI_Scatterv(all.data(), counts.data(), displs.data(), MPI_POINT,
                 local.data(), n, MPI_POINT, 0, MPI_COMM_WORLD);

    // tocke zlozimo nazaj v teke
    vector<Run> runs;
    for (int i = 0; i < n; i++) {
        if (i == 0 || local[i].runId != local[i - 1].runId)
            runs.push_back({local[i].startTime, local[i].endTime, {}});
        if (!isnan(local[i].lat))
            runs.back().points.push_back({local[i].lat, local[i].lng, local[i].timestamp});
    }

    //obdelamo vec tekov hkrati, vsakega na svojem jedru
    vector<Result> results(runs.size());
    #pragma omp parallel for
    for (int i = 0; i < (int)runs.size(); i++)
        results[i] = analyze(runs[i]);

    // zdruzimo rezultate tega racunalnika
    Result r;
    for (auto& x : results) {
        r.distanceMeters += x.distanceMeters;
        r.durationSeconds += x.durationSeconds;
        r.maxSpeedKmh = max(r.maxSpeedKmh, x.maxSpeedKmh);
        r.bestKmSeconds = min(r.bestKmSeconds, x.bestKmSeconds);
    }

    char ime[MPI_MAX_PROCESSOR_NAME];
    int dolzina;
    MPI_Get_processor_name(ime, &dolzina);
    cerr << "Racunalnik " + string(ime) + " je obdelal " + to_string(runs.size()) + " tekov\n";

    // proces 0 dobi skupni rezultat
    Result skupaj;
    MPI_Reduce(&r.distanceMeters, &skupaj.distanceMeters, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);
    MPI_Reduce(&r.durationSeconds, &skupaj.durationSeconds, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);
    MPI_Reduce(&r.maxSpeedKmh, &skupaj.maxSpeedKmh, 1, MPI_DOUBLE, MPI_MAX, 0, MPI_COMM_WORLD);
    MPI_Reduce(&r.bestKmSeconds, &skupaj.bestKmSeconds, 1, MPI_DOUBLE, MPI_MIN, 0, MPI_COMM_WORLD);

    if (rank == 0) {
        nlohmann::json izhod;
        izhod["distanceMeters"] = skupaj.distanceMeters;
        izhod["durationSeconds"] = skupaj.durationSeconds;
        izhod["maxSpeedKmh"] = skupaj.maxSpeedKmh;
        izhod["bestKmSeconds"] = skupaj.bestKmSeconds;
        cout << izhod << endl;
    }

    MPI_Type_free(&MPI_POINT);
    MPI_Finalize();
}
