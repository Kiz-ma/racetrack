// create schema for racers and add validation
const RacerSchema = new mongoose.Schema({
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true }
}, {timestamps: true});

// prevent dupes
RacerSchema.index({ firstName: 1, lastName: 1 }, { unique: true });

const Racer = mongoose.model('Racer', RacerSchema);
module.exports = Racer;