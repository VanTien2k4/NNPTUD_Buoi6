const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'username is required'],
      unique: true,
      trim: true
    },
    password: {
      type: String,
      required: [true, 'password is required']
    },
    email: {
      type: String,
      required: [true, 'email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/, 'email is invalid']
    },
    fullName: {
      type: String,
      default: ''
    },
    avatarUrl: {
      type: String,
      default: 'https://i.sstatic.net/l60Hf.png'
    },
    status: {
      type: Boolean,
      default: false
    },
    role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role'
    },
    loginCount: {
      type: Number,
      default: 0,
      min: [0, 'loginCount must be >= 0']
    },
    isDeleted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true });

userSchema.pre(/^find/, function () {
  this.where({ isDeleted: false });
});

module.exports = mongoose.model('User', userSchema);
