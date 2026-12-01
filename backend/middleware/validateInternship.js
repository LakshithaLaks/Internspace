const POSITIVE_INTEGER_REGEX = /^[1-9]\d*$/;
const MAX_LIMIT = 100;
const MAX_PG_INT = 2147483647;

/**
 * Parses a positive integer query/param string safely.
 * Returns null if the value is not a valid positive safe integer.
 */
function parsePositiveInteger(value) {
    if (typeof value !== "string" || !POSITIVE_INTEGER_REGEX.test(value.trim())) {
        return null;
    }

    const parsed = Number(value.trim());
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
        return null;
    }

    return parsed;
}

/**
 * Validates the :id route parameter as a positive 32-bit PostgreSQL integer.
 */
function validateInternshipId(req, res, next) {
    const id = parsePositiveInteger(req.params.id);

    if (id === null || id > MAX_PG_INT) {
        return res.status(400).json({
            success: false,
            message: "Invalid internship ID. ID must be a positive integer."
        });
    }

    req.internshipId = id;
    next();
}

/**
 * Validates page and limit query parameters for GET /api/internships.
 */
function validatePagination(req, res, next) {
    let page = 1;
    let limit = 10;

    if (req.query.page !== undefined) {
        const parsedPage = parsePositiveInteger(String(req.query.page));
        if (parsedPage === null) {
            return res.status(400).json({
                success: false,
                message: "Invalid page parameter. Page must be a positive integer."
            });
        }
        page = parsedPage;
    }

    if (req.query.limit !== undefined) {
        const parsedLimit = parsePositiveInteger(String(req.query.limit));
        if (parsedLimit === null || parsedLimit > MAX_LIMIT) {
            return res.status(400).json({
                success: false,
                message: `Invalid limit parameter. Limit must be a positive integer between 1 and ${MAX_LIMIT}.`
            });
        }
        limit = parsedLimit;
    }

    req.pagination = { page, limit };
    next();
}

/**
 * Validates a required non-empty string field.
 */
function validateRequiredString(value, fieldLabel) {
    if (typeof value !== "string" || value.trim().length === 0) {
        return `${fieldLabel} cannot be empty.`;
    }
    return null;
}

/**
 * Validates an optional string field (must be string, null, or undefined).
 */
function validateOptionalString(value, fieldLabel) {
    if (value === undefined || value === null) {
        return { error: null, value: value === null ? null : undefined };
    }
    if (typeof value !== "string") {
        return { error: `${fieldLabel} must be a string.`, value: undefined };
    }
    const trimmed = value.trim();
    return { error: null, value: trimmed.length > 0 ? trimmed : null };
}

/**
 * Validates request body for creating or updating an internship.
 */
function validateInternshipBody(req, res, next) {
    const body = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return res.status(400).json({
            success: false,
            message: "Request body must be a valid JSON object."
        });
    }

    const requiredChecks = [
        validateRequiredString(body.company, "Company name"),
        validateRequiredString(body.title, "Internship title"),
        validateRequiredString(body.domain, "Domain"),
        validateRequiredString(body.duration, "Duration")
    ];

    for (const error of requiredChecks) {
        if (error) {
            return res.status(400).json({
                success: false,
                message: error
            });
        }
    }

    let stipend;
    if (body.stipend !== undefined) {
        if (
            typeof body.stipend !== "number" ||
            !Number.isFinite(body.stipend) ||
            body.stipend < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Stipend must be a valid non-negative number."
            });
        }
        stipend = body.stipend;
    }

    const locationResult = validateOptionalString(body.location, "Location");
    if (locationResult.error) {
        return res.status(400).json({
            success: false,
            message: locationResult.error
        });
    }

    const descriptionResult = validateOptionalString(body.description, "Description");
    if (descriptionResult.error) {
        return res.status(400).json({
            success: false,
            message: descriptionResult.error
        });
    }

    req.validatedInternship = {
        company: body.company.trim(),
        title: body.title.trim(),
        domain: body.domain.trim(),
        duration: body.duration.trim(),
        stipend,
        location: locationResult.value,
        description: descriptionResult.value
    };

    next();
}

module.exports = {
    validateInternshipId,
    validatePagination,
    validateInternshipBody
};
