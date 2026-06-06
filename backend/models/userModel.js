var mongoose = require("mongoose");
var Schema = mongoose.Schema;
var bcrypt = require("bcrypt");

var userSchema = new Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
        },

        password: {
            type: String,
            required: true,
        },

        username: {
            type: String,
            required: true,
        },

        lastLogin: {
            type: Date,
            default: null,
        },

        height: {
            type: Number,
            default: 0,
        },

        weight: {
            type: Number,
            default: 0,
        },

        age: {
            type: Number,
            default: 0,
        },

        gender: {
            type: String,
            default: "",
        },

        currentSteps: {
            type: Number,
            default: 0,
        },

        dailyStepGoal: {
            type: Number,
            default: 0,
        },

        workoutsThisWeek: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    },
);

userSchema.pre("save", function (next) {
    var user = this;
    bcrypt.hash(user.password, 10, function (err, hash) {
        if (err) {
            return next(err);
        }
        user.password = hash;
        next();
    });
});

userSchema.statics.authenticate = function (username, password, callback) {
    this.findOne({ username: username }).exec(function (err, user) {
        if (err) return callback(err);
        if (!user) {
            var err = new Error("User not found.");
            err.status = 401;
            return callback(err);
        }
        bcrypt.compare(password, user.password, function (err, result) {
            if (err) return callback(err);
            if (result === true) {
                return callback(null, user);
            } else {
                var err = new Error("Wrong password.");
                err.status = 401;
                return callback(err);
            }
        });
    });
};

module.exports = mongoose.model("user", userSchema);
