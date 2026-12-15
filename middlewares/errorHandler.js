function errorHttp(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

function notFoundHandler(req, res) {
    res.status(404).json({
        status: 'error',
        message: 'Route tidak ditemukan',
        data: null,
    });
}

function errorHandler(err, req, res, next) {
    void next;

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            status: 'error',
            message: 'Format JSON tidak valid',
            data: null,
        });
    }

    if (err.name === 'ValidationError' || err.name === 'CastError') {
        return res.status(400).json({
            status: 'error',
            message: err.message,
            data: null,
        });
    }

    if (err.code === 11000) {
        return res.status(409).json({
            status: 'error',
            message: 'Data dengan nilai unik tersebut sudah ada',
            data: null,
        });
    }

    const statusCode = err.status || 500;

    if (statusCode === 500) console.error(err);
    res.status(statusCode).json({
        status: 'error',
        message: statusCode === 500 ? 'Terjadi kesalahan pada server' : err.message,
        data: null,
    });
}

module.exports = { errorHttp, notFoundHandler, errorHandler };
