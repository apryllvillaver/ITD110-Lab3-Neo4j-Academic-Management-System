const { getSession } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

exports.getStudents = async (req, res) => {
  const session = getSession();

  try {
    const result = await session.run(`
      MATCH (s:Student)
      OPTIONAL MATCH (s)-[:ENROLLED_IN]->(c:Course)
      RETURN s, collect(c) AS courses
      ORDER BY s.name
    `);

    const students = result.records.map(record => {
      const s = record.get('s').properties;
      const courses = record.get('courses')
        .filter(Boolean)
        .map(course => course.properties);

      return {
        id: s.id,
        name: s.name,
        email: s.email,
        program: s.program || '',
        yearLevel: s.yearLevel || '',
        status: s.status || '',
        courseIds: courses.map(course => course.id),
        courseNames: courses.map(course => `${course.courseCode} - ${course.courseName}`)
      };
    });

    res.json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.getStudent = async (req, res) => {
  const session = getSession();

  try {
    const result = await session.run(
      `
      MATCH (s:Student {id: $id})
      OPTIONAL MATCH (s)-[:ENROLLED_IN]->(c:Course)
      RETURN s, collect(c) AS courses
      `,
      { id: req.params.id }
    );

    if (result.records.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const record = result.records[0];
    const s = record.get('s').properties;
    const courses = record.get('courses')
      .filter(Boolean)
      .map(course => course.properties);

    res.json({
      id: s.id,
      name: s.name,
      email: s.email,
      program: s.program || '',
      yearLevel: s.yearLevel || '',
      status: s.status || '',
      courseIds: courses.map(course => course.id),
      courseNames: courses.map(course => `${course.courseCode} - ${course.courseName}`)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.createStudent = async (req, res) => {
  const session = getSession();

  try {
    const { name, email, program, yearLevel, status, courseIds } = req.body;
    const id = uuidv4();

    if (!Array.isArray(courseIds) || courseIds.length === 0) {
      return res.status(400).json({ message: 'Please select at least one course.' });
    }

    await session.run(
      `
      CREATE (s:Student {
        id: $id,
        name: $name,
        email: $email,
        program: $program,
        yearLevel: $yearLevel,
        status: $status
      })
      WITH s
      UNWIND $courseIds AS courseId
      MATCH (c:Course {id: courseId})
      CREATE (s)-[:ENROLLED_IN]->(c)
      RETURN s
      `,
      { id, name, email, program, yearLevel, status, courseIds }
    );

    res.status(201).json({ message: 'Student created successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.updateStudent = async (req, res) => {
  const session = getSession();

  try {
    const { name, email, program, yearLevel, status, courseIds } = req.body;

    if (!Array.isArray(courseIds) || courseIds.length === 0) {
      return res.status(400).json({ message: 'Please select at least one course.' });
    }

    await session.run(
      `
      MATCH (s:Student {id: $id})
      OPTIONAL MATCH (s)-[r:ENROLLED_IN]->(:Course)
      DELETE r
      WITH s
      SET s.name = $name,
          s.email = $email,
          s.program = $program,
          s.yearLevel = $yearLevel,
          s.status = $status
      WITH s
      UNWIND $courseIds AS courseId
      MATCH (c:Course {id: courseId})
      CREATE (s)-[:ENROLLED_IN]->(c)
      RETURN s
      `,
      { id: req.params.id, name, email, program, yearLevel, status, courseIds }
    );

    res.json({ message: 'Student updated successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.deleteStudent = async (req, res) => {
  const session = getSession();

  try {
    await session.run(
      `
      MATCH (s:Student {id: $id})
      DETACH DELETE s
      `,
      { id: req.params.id }
    );

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};