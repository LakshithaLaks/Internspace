/**
 * Handles malformed JSON request bodies without exposing internal stack traces.
 */
function jsonSyntaxErrorHandler(err, req, res, next) {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload."
        });
    }
    next(err);
}

/**
 * Handles unknown API endpoints with a consistent 404 JSON response.
 */
function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        message: "API endpoint not found."
    });
}

/**
 * Global error handler that prevents internal database or server errors
 * from leaking to API consumers.
 */
function globalErrorHandler(err, req, res, next) {
    console.error("Unhandled server error:", err && err.message ? err.message : "Unknown error");

    res.status(500).json({
        success: false,
        message: "Internal server error. Please try again later."
    });
}

module.exports = {
    jsonSyntaxErrorHandler,
    notFoundHandler,
    globalErrorHandler
};
