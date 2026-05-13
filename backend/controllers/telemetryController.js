var TelemetryModel = require('../models/telemetryModel.js');

/**
 * telemetryController.js
 *
 * @description :: Server-side logic for managing telemetrys.
 */
module.exports = {

    /**
     * telemetryController.list()
     */
    list: function (req, res) {
        TelemetryModel.find(function (err, telemetrys) {
            if (err) {
                return res.status(500).json({
                    message: 'Error when getting telemetry.',
                    error: err
                });
            }

            return res.json(telemetrys);
        });
    },

    /**
     * telemetryController.show()
     */
    show: function (req, res) {
        var id = req.params.id;

        TelemetryModel.findOne({_id: id}, function (err, telemetry) {
            if (err) {
                return res.status(500).json({
                    message: 'Error when getting telemetry.',
                    error: err
                });
            }

            if (!telemetry) {
                return res.status(404).json({
                    message: 'No such telemetry'
                });
            }

            return res.json(telemetry);
        });
    },

    /**
     * telemetryController.create()
     */
    create: function (req, res) {
        var telemetry = new TelemetryModel({

        });

        telemetry.save(function (err, telemetry) {
            if (err) {
                return res.status(500).json({
                    message: 'Error when creating telemetry',
                    error: err
                });
            }

            return res.status(201).json(telemetry);
        });
    },

    /**
     * telemetryController.update()
     */
    update: function (req, res) {
        var id = req.params.id;

        TelemetryModel.findOne({_id: id}, function (err, telemetry) {
            if (err) {
                return res.status(500).json({
                    message: 'Error when getting telemetry',
                    error: err
                });
            }

            if (!telemetry) {
                return res.status(404).json({
                    message: 'No such telemetry'
                });
            }

            
            telemetry.save(function (err, telemetry) {
                if (err) {
                    return res.status(500).json({
                        message: 'Error when updating telemetry.',
                        error: err
                    });
                }

                return res.json(telemetry);
            });
        });
    },

    /**
     * telemetryController.remove()
     */
    remove: function (req, res) {
        var id = req.params.id;

        TelemetryModel.findByIdAndRemove(id, function (err, telemetry) {
            if (err) {
                return res.status(500).json({
                    message: 'Error when deleting the telemetry.',
                    error: err
                });
            }

            return res.status(204).json();
        });
    }
};
