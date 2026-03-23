const { getSession } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

exports.getFaculty = async (req, res) => {
  const session = getSession();
  try {
    const result = await session.run(`
      MATCH (f:Faculty)
      OPTIONAL MATCH (f)-[:TEACHES]->(c:Course)
      RETURN f, c
      ORDER BY f.name
    `);

    const faculty = result.records.map(record => {
      const f = record.get('f').properties;
      const c = record.get('c') ? record.get('c').properties : null;

      return {
        id: f.id,
        name: f.name,
        email: f.email,
        department: f.department || '',
        courseId: c ? c.id : '',
        courseName: c ? c.courseName : ''
      };
    });

    res.json(faculty);
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.getOneFaculty = async (req, res) => {
  const session = getSession();
  try {
    const result = await session.run(
      `
      MATCH (f:Faculty {id: $id})
      OPTIONAL MATCH (f)-[:TEACHES]->(c:Course)
      RETURN f, c
      `,
      { id: req.params.id }
    );

    if (result.records.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    const record = result.records[0];
    const f = record.get('f').properties;
    const c = record.get('c') ? record.get('c').properties : null;

    res.json({
      id: f.id,
      name: f.name,
      email: f.email,
      department: f.department || '',
      courseId: c ? c.id : '',
      courseName: c ? c.courseName : ''
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.createFaculty = async (req, res) => {
  const session = getSession();
  try {
    const { name, email, department, courseId } = req.body;
    const id = uuidv4();

    await session.run(
      `
      MATCH (c:Course {id: $courseId})
      CREATE (f:Faculty {
        id: $id,
        name: $name,
        email: $email,
        department: $department
      })
      CREATE (f)-[:TEACHES]->(c)
      RETURN f
      `,
      { id, name, email, department, courseId }
    );

    res.status(201).json({ message: 'Faculty created successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.updateFaculty = async (req, res) => {
  const session = getSession();
  try {
    const { name, email, department, courseId } = req.body;

    await session.run(
      `
      MATCH (f:Faculty {id: $id})
      OPTIONAL MATCH (f)-[r:TEACHES]->(:Course)
      DELETE r
      WITH f
      MATCH (c:Course {id: $courseId})
      SET f.name = $name,
          f.email = $email,
          f.department = $department
      CREATE (f)-[:TEACHES]->(c)
      RETURN f
      `,
      { id: req.params.id, name, email, department, courseId }
    );

    res.json({ message: 'Faculty updated successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.deleteFaculty = async (req, res) => {
  const session = getSession();
  try {
    await session.run(
      `
      MATCH (f:Faculty {id: $id})
      DETACH DELETE f
      `,
      { id: req.params.id }
    );

    res.json({ message: 'Faculty deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};