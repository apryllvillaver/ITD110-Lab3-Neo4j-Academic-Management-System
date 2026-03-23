const neo4j = require('neo4j-driver');

let driver;

const connectDB = async () => {
  try {
    driver = neo4j.driver(
      process.env.NEO4J_URI,
      neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
    );

    await driver.verifyConnectivity();
    console.log('Neo4j Connected: localhost:7687');
  } catch (error) {
    console.error('Neo4j Connection Error:', error.message);
    process.exit(1);
  }
};

const getSession = () => {
  if (!driver) {
    throw new Error('Neo4j driver not initialized');
  }

  return driver.session({
    database: process.env.NEO4J_DATABASE
  });
};

module.exports = { connectDB, getSession };