const { spawn } = require("child_process");
const path = require("path");

const program = path.join(
    __dirname,
    "../../analysis/build/Release/analysis.exe",
);

function analyzeRuns(runs, signal) {
    const data = runs.map((run, id) => [
        id,
        run.startTime.getTime() / 1000,
        run.endTime.getTime() / 1000,
        run.route
            .map((point) => [
                point.lat,
                point.lng,
                point.timestamp.getTime() / 1000,
            ])
            .sort((a, b) => a[2] - b[2]),
    ]);
    const input = JSON.stringify(data);

    return new Promise((resolve, reject) => {
        const mpi = spawn(
            process.env.MPI_EXEC || "mpiexec",
            ["-n", process.env.MPI_PROCESSES || "2", program],
            { signal, timeout: 60000, windowsHide: true },
        );

        let output = "";
        mpi.stdout.setEncoding("utf8");
        mpi.stdout.on("data", (chunk) => (output += chunk));
        mpi.stderr.on("data", (chunk) => console.error(chunk.toString()));
        mpi.on("error", reject);
        mpi.stdin.on("error", reject);

        mpi.on("close", (code) => {
            if (code !== 0) return reject(new Error("MPI process failed"));

            try {
                resolve(JSON.parse(output));
            } catch (err) {
                reject(err);
            }
        });

        mpi.stdin.end(input + "\n");
    });
}

module.exports = { analyzeRuns };
