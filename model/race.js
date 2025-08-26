// create a schema for races with validation
const RaceSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    startTime: { type: Date, required: true },
    participants: {
        type: [
            {
                racer: { type: mongoose.Schema.Types.ObjectId, ref: 'Racer', required: true },
                carNumber: { type: Number, required: true, min: 1, max: 8},
            }
        ],
        validate: [
            {
                validator: function(value) {
                    return value.length <= 8;
                },
                message: 'Race can only have up to 8 racers'
            },
            {
                validator: function(value) {
                    const numbers = value.map(racer => racer.carNumber);
                    return numbers.length === new Set(numbers).size;
                },
                message: 'Car numbers must be unique within a race'
            }
        ]
    }
    ,
    raceStatus: {
        type: String,
        enum: ['safe', 'hazard', 'danger', 'finished'],
        default: 'safe'
    }
});

const Race = mongoose.model('Race', RaceSchema);

module.exports = Race;