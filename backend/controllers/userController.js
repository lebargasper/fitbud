var userModel = require("../models/userModel.js");
var jwt = require("jsonwebtoken");

module.exports = {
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

    create: function (req, res) {
        var user = new userModel({
            username: req.body.username,
            password: req.body.password,
            email: req.body.email,
            height: req.body.height || 0,
            weight: req.body.weight || 0,
            age: req.body.age || 0,
            gender: req.body.gender || "",
            dailyStepGoal: req.body.dailyStepGoal || 0,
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

            user.username = req.body.username ? req.body.username : user.username;
            user.password = req.body.password ? req.body.password : user.password;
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
            async function (err, user) {
                if (err || !user) {
                    var loginErr = new Error("Wrong username or password");
                    loginErr.status = 401;
                    return next(loginErr);
                }

                userModel.findOneAndUpdate(
                    { _id: user._id },
                    { lastLogin: new Date() },
                    function (updateErr) {
                        if (updateErr) console.error("lastLogin update failed:", updateErr);
                    },
                );

                if (req.body.checkPasswordOnly || (req.body.isMobile && !req.body.image)) {
                    return res.json({ status: "PASSWORD_OK", message: "Geslo pravilno. Potrebno je slikanje." });
                }

                if (!req.body.image) {
                    return res.status(400).json({ error: "Manjka slika za FaceID preverjanje." });
                }

                try {
                    const flaskResponse = await fetch("http://host.docker.internal:5000/identify", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            username: user.username,
                            image: req.body.image
                        })
                    });

                    const flaskData = await flaskResponse.json();

                    if (flaskData.authenticated && flaskData.user === user.username) {
                        var token = jwt.sign(
                            { userId: user._id, username: user.username },
                            process.env.JWT_SECRET || "skrivnost",
                            { expiresIn: "7d" }
                        );

                        return res.json({
                            message: "Login successful",
                            token: token,
                            user: {
                                id: user._id,
                                username: user.username,
                                email: user.email,
                            },
                        });
                    } else {
                        return res.status(401).json({ error: "FaceID prepoznava ni uspešna." });
                    }

                } catch (flaskErr) {
                    return res.status(500).json({ error: "FaceID strežnik ni dosegljiv." });
                }
            },
        );
    },

    loginWeb: function (req, res, next) {
        userModel.authenticate(
            req.body.username,
            req.body.password,
            function (err, user) {
                if (err || !user) {
                    return res.status(401).json({ message: "Wrong username or password" });
                }

                userModel.findOneAndUpdate(
                    { _id: user._id },
                    { lastLogin: new Date() },
                    function (updateErr) {
                        if (updateErr) console.error("lastLogin update failed:", updateErr);
                    }
                );

                var token = jwt.sign(
                    { userId: user._id, username: user.username },
                    process.env.JWT_SECRET || "skrivnost",
                    { expiresIn: "7d" }
                );

                return res.json({
                    message: "Login successful",
                    token: token,
                    user: {
                        id: user._id,
                        username: user.username,
                        email: user.email,
                    },
                });
            }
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
                    return res.json(user);
                }
            }
        });
    },
};