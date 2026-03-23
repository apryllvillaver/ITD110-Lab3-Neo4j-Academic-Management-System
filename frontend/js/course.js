const API_COURSES_PAGE = 'http://localhost:5001/api/courses';
const API_GRAPH = 'http://localhost:5001/api/courses/graph';

const courseForm = document.getElementById('courseForm');
const courseTableBody = document.getElementById('courseTableBody');
const courseFormTitle = document.getElementById('courseFormTitle');

async function loadCourses() {
  const res = await fetch(API_COURSES_PAGE);
  const courses = await res.json();

  courseTableBody.innerHTML = '';

  courses.forEach(course => {
    const studentsHtml = course.students.length
      ? `<ul class="list-inline">${course.students.map(s => `<li>${s}</li>`).join('')}</ul>`
      : '<span class="empty-text">None</span>';

    const facultyHtml = course.faculty.length
      ? `<ul class="list-inline">${course.faculty.map(f => `<li>${f}</li>`).join('')}</ul>`
      : '<span class="empty-text">None</span>';

    courseTableBody.innerHTML += `
      <tr>
        <td>${course.courseCode}</td>
        <td>${course.courseName}</td>
        <td>${course.units}</td>
        <td>${studentsHtml}</td>
        <td>${facultyHtml}</td>
        <td>
          <button class="btn btn-edit" onclick='editCourse(${JSON.stringify(course)})'>Edit</button>
          <button class="btn btn-delete" onclick="deleteCourse('${course.id}')">Delete</button>
        </td>
      </tr>
    `;
  });

  if (courses.length === 0) {
    courseTableBody.innerHTML = `<tr><td colspan="6" class="empty-text">No courses found.</td></tr>`;
  }
}

async function renderGraph() {
  const container = document.getElementById('graphNetwork');
  if (!container) return;

  try {
    const res = await fetch(API_GRAPH);
    const graph = await res.json();

    const nodes = new vis.DataSet(
      graph.nodes.map(node => {
        let color = '#94a3b8';
        let shape = 'dot';
        let size = 20;

        if (node.group === 'Student') {
          color = '#60a5fa';
          shape = 'dot';
          size = 18;
        } else if (node.group === 'Course') {
          color = '#a78bfa';
          shape = 'box';
          size = 22;
        } else if (node.group === 'Faculty') {
          color = '#34d399';
          shape = 'diamond';
          size = 20;
        }

        return {
          id: node.id,
          label: node.label,
          title: node.title,
          color,
          shape,
          size,
          font: {
            face: 'Inter',
            size: 14,
            color: '#1e293b'
          }
        };
      })
    );

    const edges = new vis.DataSet(
      graph.edges.map(edge => ({
        from: edge.from,
        to: edge.to,
        label: edge.label,
        arrows: 'to',
        font: {
          align: 'middle',
          size: 11
        },
        color: {
          color: '#94a3b8',
          highlight: '#64748b'
        },
        smooth: {
          type: 'dynamic'
        }
      }))
    );

    const data = { nodes, edges };

    const options = {
      autoResize: true,
      physics: {
        enabled: true,
        stabilization: false,
        barnesHut: {
          gravitationalConstant: -2500,
          springLength: 140,
          springConstant: 0.04
        }
      },
      interaction: {
        hover: true,
        tooltipDelay: 100,
        navigationButtons: true
      },
      nodes: {
        borderWidth: 0,
        shadow: true
      },
      edges: {
        width: 2,
        shadow: false
      }
    };

    new vis.Network(container, data, options);
  } catch (error) {
    container.innerHTML = '<p class="empty-text" style="padding:16px;">Unable to load graph visualization.</p>';
    console.error('Graph load error:', error);
  }
}

courseForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = document.getElementById('courseHiddenId').value;
  const payload = {
    courseCode: document.getElementById('courseCode').value,
    courseName: document.getElementById('courseName').value,
    units: Number(document.getElementById('units').value)
  };

  const method = id ? 'PUT' : 'POST';
  const url = id ? `${API_COURSES_PAGE}/${id}` : API_COURSES_PAGE;

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.message || 'Operation failed');
    return;
  }

  resetCourseForm();
  await loadCourses();
  await renderGraph();
});

function editCourse(course) {
  document.getElementById('courseHiddenId').value = course.id;
  document.getElementById('courseCode').value = course.courseCode;
  document.getElementById('courseName').value = course.courseName;
  document.getElementById('units').value = course.units;
  courseFormTitle.textContent = 'Edit Course';
}

async function deleteCourse(id) {
  if (!confirm('Delete this course?')) return;

  await fetch(`${API_COURSES_PAGE}/${id}`, { method: 'DELETE' });
  await loadCourses();
  await renderGraph();
}

function resetCourseForm() {
  courseForm.reset();
  document.getElementById('courseHiddenId').value = '';
  courseFormTitle.textContent = 'Add Course';
}

loadCourses();
renderGraph();