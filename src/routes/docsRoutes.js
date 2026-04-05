const router = require('express').Router();
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('../config/swagger');

router.use('/', swaggerUi.serve);
router.get('/', swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Finance Dashboard API Docs',
  swaggerOptions: {
    persistAuthorization: true,
  },
}));

// Also expose the raw OpenAPI JSON
router.get('/json', (req, res) => res.json(swaggerSpec));

module.exports = router;
