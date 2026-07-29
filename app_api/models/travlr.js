const mongoose = require('mongoose');

const currencyStringValidator = (value) => {
    if (!value) {
        return false;
    }

    const cleanedValue = value
        .toString()
        .replace(/,/g, '')
        .replace(/[^0-9.]/g, '');

    const numericValue = Number(cleanedValue);

    return !Number.isNaN(numericValue) && numericValue > 0;
};

const tripLengthValidator = (value) => {
    if (!value) {
        return false;
    }

    const lengthMatch = value.toString().match(/\d+/);

    if (!lengthMatch) {
        return false;
    }

    const numericLength = Number(lengthMatch[0]);

    return !Number.isNaN(numericLength) && numericLength > 0;
};

const tripSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: [true, 'Trip code is required.'],
            trim: true,
            uppercase: true,
            unique: true,
            index: true,
            match: [
                /^[A-Z0-9_-]+$/,
                'Trip code may only contain letters, numbers, underscores, and hyphens.'
            ]
        },
        name: {
            type: String,
            required: [true, 'Trip name is required.'],
            trim: true,
            maxlength: [100, 'Trip name cannot exceed 100 characters.'],
            index: true
        },
        length: {
            type: String,
            required: [true, 'Trip length is required.'],
            trim: true,
            validate: {
                validator: tripLengthValidator,
                message: 'Trip length must contain a positive number.'
            }
        },
        start: {
            type: Date,
            required: [true, 'Trip start date is required.'],
            index: true
        },
        resort: {
            type: String,
            required: [true, 'Trip resort is required.'],
            trim: true,
            maxlength: [100, 'Trip resort cannot exceed 100 characters.'],
            index: true
        },
        perPerson: {
            type: String,
            required: [true, 'Trip price per person is required.'],
            trim: true,
            validate: {
                validator: currencyStringValidator,
                message: 'Trip price per person must contain a positive numeric value.'
            }
        },
        image: {
            type: String,
            required: [true, 'Trip image is required.'],
            trim: true,
            maxlength: [150, 'Trip image path cannot exceed 150 characters.']
        },
        description: {
            type: String,
            required: [true, 'Trip description is required.'],
            trim: true,
            maxlength: [1000, 'Trip description cannot exceed 1000 characters.']
        }
    },
    {
        timestamps: true
    }
);

tripSchema.index({ resort: 1, start: 1 });
tripSchema.index({ resort: 1, name: 1 });
tripSchema.index({ start: 1, name: 1 });

module.exports = mongoose.models.trips || mongoose.model('trips', tripSchema);