const Joi = require('joi');

// participant schema requires a racer to have an assigned car number
const participantSchema = Joi.object({
    racer: Joi.string().required(), // reference racer by ID or name
    carNumber: Joi.number().integer().min(1).max(8).required()
});

//
const raceSchema = Joi.object({
    name: Joi.string().trim().required(),
    startTime: Joi.date().required(),
    participants: Joi.array()
        .items(participantSchema)
        .max(8)
        .custom((participants, helper) => {
            // Unique car numbers
            const numbers = participants.map(p => p.carNumber);
            if (numbers.length !== new Set(numbers).size) {
                return helper.message("Car numbers must be unique within a race");
            }

            // Unique racers
            const racerIds = participants.map(p => p.racer);
            if (racerIds.length !== new Set(racerIds).size) {
                return helper.message("A racer can only participate once per race");
            }

            return participants;
        })
        .required(),
    raceStatus: Joi.string().valid('scheduled', 'safe','hazard','danger','finished').default('safe')
});

module.exports = raceSchema;