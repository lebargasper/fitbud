var RunModel = require("../models/runModel.js");

/**
 * runController.js
 *
 * @description :: Server-side logic for managing runs.
 */
module.exports = {
    /**
     * runController.list()
     */
    list: function (req, res) {
        RunModel.find(function (err, runs) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting run.",
                    error: err,
                });
            }

            return res.json(runs);
        });
    },

    /**
     * runController.show()
     */
    show: function (req, res) {
        var id = req.params.id;

        RunModel.findOne({ _id: id }, function (err, run) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting run.",
                    error: err,
                });
            }

            if (!run) {
                return res.status(404).json({
                    message: "No such run",
                });
            }

            return res.json(run);
        });
    },

    /**
     * runController.create()
     */
    create: function (req, res) {
        var run = new RunModel({});

        run.save(function (err, run) {
            if (err) {
                return res.status(500).json({
                    message: "Error when creating run",
                    error: err,
                });
            }

            return res.status(201).json(run);
        });
    },

    /**
     * runController.update()
     */
    update: function (req, res) {
        var id = req.params.id;

        RunModel.findOne({ _id: id }, function (err, run) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting run",
                    error: err,
                });
            }

            if (!run) {
                return res.status(404).json({
                    message: "No such run",
                });
            }

            run.save(function (err, run) {
                if (err) {
                    return res.status(500).json({
                        message: "Error when updating run.",
                        error: err,
                    });
                }

                return res.json(run);
            });
        });
    },

    /**
     * runController.remove()
     */
    remove: function (req, res) {
        var id = req.params.id;

        RunModel.findByIdAndRemove(id, function (err, run) {
            if (err) {
                return res.status(500).json({
                    message: "Error when deleting the run.",
                    error: err,
                });
            }

            return res.status(204).json();
        });
    },
};
