const { parseIsoDate } = require("../utils/dateUtils");

const POSITIVE_INTEGER_REGEX = /^[1-9]\d*$/;
const MAX_PG_INT = 2147483647;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+\d\s()-]{10,18}$/;

function isNonEmptyString(val, maxLen = 500) {
    return typeof val === "string" && val.trim().length > 0 && val.trim().length <= maxLen;
}

function isValidEmail(val) {
    return typeof val === "string" && EMAIL_REGEX.test(val.trim()) && val.trim().length <= 254;
}

function isValidPhone(val) {
    if (typeof val !== "string") return false;
    const trimmed = val.trim();
    if (!PHONE_REGEX.test(trimmed)) return false;
    const digits = trimmed.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15;
}

function isValidHttpUrl(val) {
    if (typeof val !== "string" || val.trim().length === 0 || val.trim().length > 1000) {
        return false;
    }
    try {
        const parsed = new URL(val.trim());
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

function validatePasswordStrength(password) {
    if (typeof password !== "string" || password.length < 8) {
        return "Password must be at least 8 characters long.";
    }
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
        return "Password must include at least one uppercase letter, one lowercase letter, and one number.";
    }
    return null;
}

function parsePositiveInt(raw) {
    if (typeof raw !== "string" || !POSITIVE_INTEGER_REGEX.test(raw.trim())) {
        return null;
    }
    const n = Number(raw.trim());
    if (!Number.isSafeInteger(n) || n < 1 || n > MAX_PG_INT) {
        return null;
    }
    return n;
}

function validateParamId(paramName, label = "ID") {
    return (req, res, next) => {
        const parsed = parsePositiveInt(req.params[paramName]);
        if (parsed === null) {
            return res.status(400).json({
                success: false,
                message: `Invalid ${label}. Must be a positive integer.`
            });
        }
        req.parsedParams = req.parsedParams || {};
        req.parsedParams[paramName] = parsed;
        next();
    };
}

function validateRegisterBody(req, res, next) {
    const b = req.body || {};
    if (!isNonEmptyString(b.full_name, 120)) {
        return res.status(400).json({ success: false, message: "Full name is required." });
    }
    if (!isValidEmail(b.email)) {
        return res.status(400).json({ success: false, message: "Please provide a valid email address." });
    }
    if (!isValidPhone(b.phone)) {
        return res.status(400).json({ success: false, message: "Please provide a valid 10 to 15 digit phone number." });
    }
    const pwError = validatePasswordStrength(b.password);
    if (pwError) {
        return res.status(400).json({ success: false, message: pwError });
    }
    if (b.password !== b.confirm_password) {
        return res.status(400).json({ success: false, message: "Password and Confirm Password must match." });
    }
    if (!isNonEmptyString(b.college_name, 180)) {
        return res.status(400).json({ success: false, message: "College/University name is required." });
    }
    if (!isNonEmptyString(b.department, 120)) {
        return res.status(400).json({ success: false, message: "Department/Branch is required." });
    }
    if (!isNonEmptyString(b.study_year, 60)) {
        return res.status(400).json({ success: false, message: "Current year of study is required." });
    }

    let interestedDomains = [];
    if (Array.isArray(b.interested_domains)) {
        interestedDomains = b.interested_domains
            .filter((d) => typeof d === "string" && d.trim().length > 0)
            .map((d) => d.trim().slice(0, 80));
    } else if (isNonEmptyString(b.interested_domain, 80)) {
        interestedDomains = [b.interested_domain.trim()];
    }

    let preferredDurationDays = null;
    if (b.preferred_duration_days !== undefined && b.preferred_duration_days !== null && b.preferred_duration_days !== "") {
        const parsedDur = Number(b.preferred_duration_days);
        if (!Number.isInteger(parsedDur) || parsedDur < 1 || parsedDur > 365) {
            return res.status(400).json({ success: false, message: "Preferred duration must be a valid positive number of days." });
        }
        preferredDurationDays = parsedDur;
    }

    req.validatedRegister = {
        full_name: b.full_name.trim(),
        email: b.email.trim().toLowerCase(),
        phone: b.phone.trim(),
        password: b.password,
        college_name: b.college_name.trim(),
        department: b.department.trim(),
        study_year: b.study_year.trim(),
        interested_domains: interestedDomains,
        preferred_duration_days: preferredDurationDays
    };
    next();
}

function validateLoginBody(req, res, next) {
    const b = req.body || {};
    if (!isValidEmail(b.email)) {
        return res.status(400).json({ success: false, message: "Please provide a valid email address." });
    }
    if (typeof b.password !== "string" || b.password.length === 0) {
        return res.status(400).json({ success: false, message: "Password is required." });
    }
    req.validatedLogin = {
        email: b.email.trim().toLowerCase(),
        password: b.password
    };
    next();
}

function validateProfileBody(req, res, next) {
    const b = req.body || {};
    if (!isNonEmptyString(b.full_name, 120)) {
        return res.status(400).json({ success: false, message: "Full name cannot be empty." });
    }
    if (!isValidPhone(b.phone)) {
        return res.status(400).json({ success: false, message: "Please provide a valid 10 to 15 digit phone number." });
    }
    if (!isNonEmptyString(b.college_name, 180)) {
        return res.status(400).json({ success: false, message: "College name cannot be empty." });
    }
    if (!isNonEmptyString(b.department, 120)) {
        return res.status(400).json({ success: false, message: "Department cannot be empty." });
    }
    if (!isNonEmptyString(b.study_year, 60)) {
        return res.status(400).json({ success: false, message: "Current year of study cannot be empty." });
    }

    let interestedDomains = [];
    if (Array.isArray(b.interested_domains)) {
        interestedDomains = b.interested_domains
            .filter((d) => typeof d === "string" && d.trim().length > 0)
            .map((d) => d.trim().slice(0, 80));
    }

    let preferredDurationDays = null;
    if (b.preferred_duration_days !== undefined && b.preferred_duration_days !== null && b.preferred_duration_days !== "") {
        const parsedDur = Number(b.preferred_duration_days);
        if (!Number.isInteger(parsedDur) || parsedDur < 1 || parsedDur > 365) {
            return res.status(400).json({ success: false, message: "Preferred duration must be between 1 and 365 days." });
        }
        preferredDurationDays = parsedDur;
    }

    req.validatedProfile = {
        full_name: b.full_name.trim(),
        phone: b.phone.trim(),
        college_name: b.college_name.trim(),
        department: b.department.trim(),
        study_year: b.study_year.trim(),
        interested_domains: interestedDomains,
        preferred_duration_days: preferredDurationDays
    };
    next();
}

function validateApplicationBody(req, res, next) {
    const b = req.body || {};
    const internshipId = Number(b.internship_id);
    if (!Number.isInteger(internshipId) || internshipId < 1 || internshipId > MAX_PG_INT) {
        return res.status(400).json({ success: false, message: "A valid internship ID is required." });
    }
    if (!isNonEmptyString(b.full_name, 120)) {
        return res.status(400).json({ success: false, message: "Full name is required." });
    }
    if (!isValidEmail(b.email)) {
        return res.status(400).json({ success: false, message: "Valid email address is required." });
    }
    if (!isValidPhone(b.phone)) {
        return res.status(400).json({ success: false, message: "Valid phone number is required." });
    }
    if (!isNonEmptyString(b.college_name, 180)) {
        return res.status(400).json({ success: false, message: "College name is required." });
    }
    if (!isNonEmptyString(b.department, 120)) {
        return res.status(400).json({ success: false, message: "Department is required." });
    }
    if (!isNonEmptyString(b.study_year, 60)) {
        return res.status(400).json({ success: false, message: "Current year of study is required." });
    }
    if (!parseIsoDate(b.preferred_start_date)) {
        return res.status(400).json({ success: false, message: "Valid preferred start date (YYYY-MM-DD) is required." });
    }
    if (!isValidHttpUrl(b.resume_url)) {
        return res.status(400).json({ success: false, message: "Please provide a valid Resume URL starting with http:// or https://." });
    }
    if (!isNonEmptyString(b.motivation, 2000)) {
        return res.status(400).json({ success: false, message: "Please explain why you want to join this internship." });
    }

    req.validatedApplication = {
        internship_id: internshipId,
        full_name: b.full_name.trim(),
        email: b.email.trim().toLowerCase(),
        phone: b.phone.trim(),
        college_name: b.college_name.trim(),
        department: b.department.trim(),
        study_year: b.study_year.trim(),
        preferred_start_date: b.preferred_start_date.trim(),
        resume_url: b.resume_url.trim(),
        motivation: b.motivation.trim()
    };
    next();
}

function validateTaskSubmissionBody(req, res, next) {
    const b = req.body || {};
    const githubUrl = typeof b.github_url === "string" ? b.github_url.trim() : "";
    const deployedUrl = typeof b.deployed_url === "string" ? b.deployed_url.trim() : "";

    if (!githubUrl && !deployedUrl) {
        return res.status(400).json({
            success: false,
            message: "At least one valid URL (GitHub repository URL or deployed project URL) is required."
        });
    }

    if (githubUrl && !isValidHttpUrl(githubUrl)) {
        return res.status(400).json({
            success: false,
            message: "GitHub repository URL must be a valid http:// or https:// URL."
        });
    }

    if (deployedUrl && !isValidHttpUrl(deployedUrl)) {
        return res.status(400).json({
            success: false,
            message: "Deployed project URL must be a valid http:// or https:// URL."
        });
    }

    req.validatedTaskSubmission = {
        github_url: githubUrl || null,
        deployed_url: deployedUrl || null
    };
    next();
}

function validateContactBody(req, res, next) {
    const b = req.body || {};
    if (!isNonEmptyString(b.name, 120)) {
        return res.status(400).json({ success: false, message: "Name is required." });
    }
    if (!isValidEmail(b.email)) {
        return res.status(400).json({ success: false, message: "Please provide a valid email address." });
    }
    if (!isNonEmptyString(b.subject, 200)) {
        return res.status(400).json({ success: false, message: "Subject is required." });
    }
    if (!isNonEmptyString(b.message, 3000)) {
        return res.status(400).json({ success: false, message: "Message is required." });
    }
    req.validatedContact = {
        name: b.name.trim(),
        email: b.email.trim().toLowerCase(),
        subject: b.subject.trim(),
        message: b.message.trim()
    };
    next();
}

module.exports = {
    isNonEmptyString,
    isValidEmail,
    isValidPhone,
    isValidHttpUrl,
    parsePositiveInt,
    validateParamId,
    validateRegisterBody,
    validateLoginBody,
    validateProfileBody,
    validateApplicationBody,
    validateTaskSubmissionBody,
    validateContactBody
};
