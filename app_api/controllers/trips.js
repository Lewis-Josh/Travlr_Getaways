const Trip = require('../models/travlr');
const { buildTripQuery } = require('../utils/trip-query-builder');

const requiredTripFields = [
    'code',
    'name',
    'length',
    'start',
    'resort',
    'perPerson',
    'image',
    'description'
];

const validateTripPayload = (body) => {
    const missingFields = requiredTripFields.filter((field) => {
        return !body[field];
    });

    return missingFields;
};

const normalizeTripCode = (tripCode) => {
    if (!tripCode) {
        return '';
    }

    return tripCode
        .toString()
        .trim()
        .toUpperCase();
};

const handleTripError = (err, res, defaultMessage) => {
    console.error(defaultMessage, err);

    if (err.name === 'ValidationError') {
        const validationMessages = Object.values(err.errors).map((error) => {
            return error.message;
        });

        return res.status(400).json({
            message: 'Trip validation failed.',
            errors: validationMessages
        });
    }

    if (err.code === 11000) {
        return res.status(409).json({
            message: 'A trip with this code already exists.'
        });
    }

    return res.status(500).json({
        message: defaultMessage
    });
};

const tripsList = async (req, res) => {
    try {
        const tripQuery = buildTripQuery(req.query);

        const trips = await Trip.find(tripQuery.filter)
            .sort(tripQuery.sort)
            .exec();

        return res.status(200).json(trips);
    } catch (err) {
        return handleTripError(
            err,
            res,
            'Unable to retrieve trips.'
        );
    }
};

const tripsFindByCode = async (req, res) => {
    const tripCode = normalizeTripCode(req.params.tripCode);

    if (!tripCode) {
        return res.status(400).json({
            message: 'Trip code is required.'
        });
    }

    try {
        const trip = await Trip.find({ code: tripCode }).exec();

        if (!trip || trip.length === 0) {
            return res.status(404).json({
                message: 'Trip not found.'
            });
        }

        return res.status(200).json(trip);
    } catch (err) {
        return handleTripError(
            err,
            res,
            'Unable to retrieve trip.'
        );
    }
};

const tripsAddTrip = async (req, res) => {
    const missingFields = validateTripPayload(req.body);

    if (missingFields.length > 0) {
        return res.status(400).json({
            message: 'Missing required trip fields.',
            missingFields: missingFields
        });
    }

    try {
        const newTrip = await Trip.create({
            code: normalizeTripCode(req.body.code),
            name: req.body.name,
            length: req.body.length,
            start: req.body.start,
            resort: req.body.resort,
            perPerson: req.body.perPerson,
            image: req.body.image,
            description: req.body.description
        });

        return res.status(201).json(newTrip);
    } catch (err) {
        return handleTripError(
            err,
            res,
            'Unable to add trip.'
        );
    }
};

const tripsUpdateTrip = async (req, res) => {
    const tripCode = normalizeTripCode(req.params.tripCode);

    if (!tripCode) {
        return res.status(400).json({
            message: 'Trip code is required.'
        });
    }

    const missingFields = validateTripPayload(req.body);

    if (missingFields.length > 0) {
        return res.status(400).json({
            message: 'Missing required trip fields.',
            missingFields: missingFields
        });
    }

    try {
        const updatedTrip = await Trip.findOneAndUpdate(
            { code: tripCode },
            {
                code: normalizeTripCode(req.body.code),
                name: req.body.name,
                length: req.body.length,
                start: req.body.start,
                resort: req.body.resort,
                perPerson: req.body.perPerson,
                image: req.body.image,
                description: req.body.description
            },
            {
                new: true,
                runValidators: true
            }
        ).exec();

        if (!updatedTrip) {
            return res.status(404).json({
                message: 'Trip not found.'
            });
        }

        return res.status(200).json(updatedTrip);
    } catch (err) {
        return handleTripError(
            err,
            res,
            'Unable to update trip.'
        );
    }
};

module.exports = {
    tripsList,
    tripsFindByCode,
    tripsAddTrip,
    tripsUpdateTrip
};