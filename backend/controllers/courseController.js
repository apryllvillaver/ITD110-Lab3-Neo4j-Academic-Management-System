const { getSession } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

exports.getCourses = async (req, res) => {
  const session = getSession();
  try {
    const result = await session.run(`
      MATCH (c:Course)
      OPTIONAL MATCH (s:Student)-[:ENROLLED_IN]->(c)
      OPTIONAL MATCH (f:Faculty)-[:TEACHES]->(c)
      RETURN c,
             collect(DISTINCT s.name) AS students,
             collect(DISTINCT f.name) AS faculty
      ORDER BY c.courseCode
    `);

    const courses = result.records.map(record => {
      const c = record.get('c').properties;
      return {
        id: c.id,
        courseCode: c.courseCode,
        courseName: c.courseName,
        units: c.units,
        students: record.get('students').filter(Boolean),
        faculty: record.get('faculty').filter(Boolean)
      };
    });

    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.getCourse = async (req, res) => {
  const session = getSession();
  try {
    const result = await session.run(
      `
      MATCH (c:Course {id: $id})
      OPTIONAL MATCH (s:Student)-[:ENROLLED_IN]->(c)
      OPTIONAL MATCH (f:Faculty)-[:TEACHES]->(c)
      RETURN c,
             collect(DISTINCT s.name) AS students,
             collect(DISTINCT f.name) AS faculty
      `,
      { id: req.params.id }
    );

    if (result.records.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const record = result.records[0];
    const c = record.get('c').properties;

    res.json({
      id: c.id,
      courseCode: c.courseCode,
      courseName: c.courseName,
      units: c.units,
      students: record.get('students').filter(Boolean),
      faculty: record.get('faculty').filter(Boolean)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.createCourse = async (req, res) => {
  const session = getSession();
  try {
    const { courseCode, courseName, units } = req.body;
    const id = uuidv4();

    await session.run(
      `
      CREATE (c:Course {
        id: $id,
        courseCode: $courseCode,
        courseName: $courseName,
        units: $units
      })
      RETURN c
      `,
      { id, courseCode, courseName, units }
    );

    res.status(201).json({ message: 'Course created successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.updateCourse = async (req, res) => {
  const session = getSession();
  try {
    const { courseCode, courseName, units } = req.body;

    await session.run(
      `
      MATCH (c:Course {id: $id})
      SET c.courseCode = $courseCode,
          c.courseName = $courseName,
          c.units = $units
      RETURN c
      `,
      { id: req.params.id, courseCode, courseName, units }
    );

    res.json({ message: 'Course updated successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.deleteCourse = async (req, res) => {
  const session = getSession();
  try {
    await session.run(
      `
      MATCH (c:Course {id: $id})
      DETACH DELETE c
      `,
      { id: req.params.id }
    );

    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};

exports.getGraphData = async (req, res) => {
  const session = getSession();

  try {
    const result = await session.run(`
      MATCH (n)
      OPTIONAL MATCH (n)-[r]->(m)
      RETURN collect(DISTINCT n) AS nodes, collect(DISTINCT r) AS relationships, collect(DISTINCT m) AS targets
    `);

    const record = result.records[0];

    const rawNodes = [
      ...record.get('nodes'),
      ...record.get('targets').filter(Boolean)
    ];

    const uniqueNodesMap = new Map();

    rawNodes.forEach((node) => {
      if (!node) return;
      const props = node.properties;
      const labels = node.labels;
      const id = props.id || `${labels[0]}-${node.elementId}`;

      if (!uniqueNodesMap.has(id)) {
        uniqueNodesMap.set(id, {
          id,
          label:
            props.name ||
            props.courseName ||
            props.courseCode ||
            labels[0],
          group: labels[0],
          title: Object.entries(props)
            .map(([key, value]) => `${key}: ${value}`)
            .join('\n')
        });
      }
    });

    const nodes = Array.from(uniqueNodesMap.values());

    const relationships = record
      .get('relationships')
      .filter(Boolean)
      .map((rel) => ({
        from: rel.startNodeElementId,
        to: rel.endNodeElementId,
        label: rel.type
      }));

    const elementIdToCustomId = new Map();

    rawNodes.forEach((node) => {
      if (!node) return;
      const props = node.properties;
      const labels = node.labels;
      const customId = props.id || `${labels[0]}-${node.elementId}`;
      elementIdToCustomId.set(node.elementId, customId);
    });

    const edges = relationships
      .map((rel) => ({
        from: elementIdToCustomId.get(rel.from),
        to: elementIdToCustomId.get(rel.to),
        label: rel.label
      }))
      .filter((edge) => edge.from && edge.to);

    res.json({ nodes, edges });
  } catch (error) {
    res.status(500).json({ message: error.message });
  } finally {
    await session.close();
  }
};