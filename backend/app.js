var createError = require("http-errors");
var express = require("express");
var path = require("path");
var cookieParser = require("cookie-parser");
var logger = require("morgan");
var cors = require("cors");

var dotenv = require("dotenv");
dotenv.config();

var indexRouter = require("./routes/index");
var userRouter = require("./routes/userRoutes");
const weatherRoutes = require("./routes/weatherRoutes");
const runRoutes = require("./routes/runRoutes");
const calorieRouter = require("./routes/calorieRoutes");
const { initMQTT } = require("./services/mqttService");

var mongoose = require("mongoose");
mongoose.set("strictQuery", false);
var mongoDB = process.env.MONGO_DB;

mongoose
    .connect(mongoDB)
    .then(() => console.log("MongoDB connected"))
    .catch((err) => console.log("MongoDB error:", err));
mongoose.Promise = global.Promise;

var db = mongoose.connection;
db.on("error", console.error.bind(console, "MongoDB connection error:"));

var app = express();

initMQTT();

// view engine setup
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "hbs");

app.use(logger("dev"));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));
app.use(
    cors({
        origin: "*", // za dev
        methods: ["GET", "POST", "PUT", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
    }),
);

app.use("/", indexRouter);
app.use("/user", userRouter);
app.use("/weather", weatherRoutes);
app.use("/run", runRoutes);
app.use("/api/analysis", require("./routes/analysisRoutes"));
app.use("/", calorieRouter);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
    next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
    // set locals, only providing error in development
    res.locals.message = err.message;
    res.locals.error = req.app.get("env") === "development" ? err : {};

    // render the error page
    res.status(err.status || 500);
    res.render("error");
});

module.exports = app;
