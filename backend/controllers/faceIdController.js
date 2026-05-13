var faceIdModel = require("../models/faceIdModel.js");

/**
 * faceIdController.js
 *
 * @description :: Server-side logic for managing faceIds.
 */
module.exports = {
    /**
     * faceIdController.list()
     */
    list: function (req, res) {
        faceIdModel.find(function (err, faceIds) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting faceId.",
                    error: err,
                });
            }

            return res.json(faceIds);
        });
    },

    /**
     * faceIdController.show()
     */
    show: function (req, res) {
        var id = req.params.id;

        faceIdModel.findOne({ _id: id }, function (err, faceId) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting faceId.",
                    error: err,
                });
            }

            if (!faceId) {
                return res.status(404).json({
                    message: "No such faceId",
                });
            }

            return res.json(faceId);
        });
    },

    /**
     * faceIdController.create()
     */
    create: function (req, res) {
        var faceId = new faceIdModel({});

        faceId.save(function (err, faceId) {
            if (err) {
                return res.status(500).json({
                    message: "Error when creating faceId",
                    error: err,
                });
            }

            return res.status(201).json(faceId);
        });
    },

    /**
     * faceIdController.update()
     */
    update: function (req, res) {
        var id = req.params.id;

        faceIdModel.findOne({ _id: id }, function (err, faceId) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting faceId",
                    error: err,
                });
            }

            if (!faceId) {
                return res.status(404).json({
                    message: "No such faceId",
                });
            }

            faceId.save(function (err, faceId) {
                if (err) {
                    return res.status(500).json({
                        message: "Error when updating faceId.",
                        error: err,
                    });
                }

                return res.json(faceId);
            });
        });
    },

    /**
     * faceIdController.remove()
     */
    remove: function (req, res) {
        var id = req.params.id;

        faceIdModel.findByIdAndRemove(id, function (err, faceId) {
            if (err) {
                return res.status(500).json({
                    message: "Error when deleting the faceId.",
                    error: err,
                });
            }

            return res.status(204).json();
        });
    },
};
