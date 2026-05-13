var userModel = require("../models/userModel.js");
var jwt = require("jsonwebtoken");

/**
 * userController.js
 *
 * @description :: Server-side logic for managing users.
 */
module.exports = {
    /**
     * userController.list()
     */
    list: function (req, res) {
        userModel.find(function (err, users) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting user.",
                    error: err,
                });
            }

            return res.json(users);
        });
    },

    /**
     * userController.show()
     */
    show: function (req, res) {
        var id = req.params.id;

        userModel.findOne({ _id: id }, function (err, user) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting user.",
                    error: err,
                });
            }

            if (!user) {
                return res.status(404).json({
                    message: "No such user",
                });
            }

            return res.json(user);
        });
    },

    /**
     * userController.create()
     */
    create: function (req, res) {
        var user = new userModel({
            username: req.body.username,
            password: req.body.password,
            email: req.body.email,
        });

        user.save(function (err, user) {
            if (err) {
                return res.status(500).json({
                    message: "Error when creating user",
                    error: err,
                });
            }

            const token = jwt.sign(
                { userId: user._id, username: user.username },
                process.env.JWT_SECRET,
                { expiresIn: "7d" },
            );

            return res.status(201).json({
                token: token,
                user: {
                    id: user._id,
                    username: user.username,
                    email: user.email,
                },
            });
        });
    },

    /**
     * userController.update()
     */
    update: function (req, res) {
        var id = req.params.id;

        userModel.findOne({ _id: id }, function (err, user) {
            if (err) {
                return res.status(500).json({
                    message: "Error when getting user",
                    error: err,
                });
            }

            if (!user) {
                return res.status(404).json({
                    message: "No such user",
                });
            }

            user.username = req.body.username
                ? req.body.username
                : user.username;
            user.password = req.body.password
                ? req.body.password
                : user.password;
            user.email = req.body.email ? req.body.email : user.email;

            user.save(function (err, user) {
                if (err) {
                    return res.status(500).json({
                        message: "Error when updating user.",
                        error: err,
                    });
                }

                return res.json(user);
            });
        });
    },

    /**
     * userController.remove()
     */
    remove: function (req, res) {
        var id = req.params.id;

        userModel.findByIdAndRemove(id, function (err, user) {
            if (err) {
                return res.status(500).json({
                    message: "Error when deleting the user.",
                    error: err,
                });
            }

            return res.status(204).json();
        });
    },

    login: function (req, res, next) {
        userModel.authenticate(
            req.body.username,
            req.body.password,
            function (err, user) {
                if (err || !user) {
                    var err = new Error("Wrong username or paassword");
                    err.status = 401;
                    return next(err);
                }

                const token = jwt.sign(
                    {
                        userId: user._id,
                        username: user.username,
                    },
                    process.env.JWT_SECRET,
                    {
                        expiresIn: "7d",
                    },
                );

                //res.redirect('/users/profile');
                return res.json({
                    message: "Login successful",
                    token: token,
                    user: {
                        id: user._id,
                        username: user.username,
                        email: user.email,
                    },
                });
            },
        );
    },

    profile: function (req, res, next) {
        userModel.findById(req.user.userId).exec(function (error, user) {
            if (error) {
                return next(error);
            } else {
                if (user === null) {
                    var err = new Error("Not authorized, go back!");
                    err.status = 400;
                    return next(err);
                } else {
                    //return res.render('user/profile', user);
                    return res.json(user);
                }
            }
        });
    },
};
