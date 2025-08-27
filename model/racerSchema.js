const Joi = require('joi');

const racerSchema = Joi.object({
    firstName: Joi.string().trim().required(),
    lastName: Joi.string().trim().required()
});

module.exports = racerSchema;