const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const userRoutes = require('./routes/userRoutes');
const roleRoutes = require('./routes/roleRoutes');
const { enableUser, disableUser } = require('./controllers/userController');
const { authMiddleware } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.use(express.json());
app.use(cors());

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use('/users', userRoutes);
app.use('/roles', roleRoutes);

app.post('/enable', authMiddleware, enableUser);
app.post('/disable', authMiddleware, disableUser);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
