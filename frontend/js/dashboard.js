const API_STUDENTS = 'http://localhost:5001/api/students';
const API_FACULTY = 'http://localhost:5001/api/faculty';
const API_COURSES = 'http://localhost:5001/api/courses';
const API_GRAPH = 'http://localhost:5001/api/courses/graph';

let overviewChartInstance;
let statusChartInstance;
let courseEnrollmentChartInstance;

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch: ${url}`);
  }
  return res.json();
}

async function loadDashboard() {
  try {
    const [students, faculty, courses, graph] = await Promise.all([
      fetchJSON(API_STUDENTS),
      fetchJSON(API_FACULTY),
      fetchJSON(API_COURSES),
      fetchJSON(API_GRAPH)
    ]);

    updateStatCards(students, faculty, courses);
    renderOverviewChart(students, faculty, courses);
    renderStatusChart(students);
    renderCourseEnrollmentChart(courses);
    updateSummary(students, faculty, courses);
    renderGraph(graph);
  } catch (error) {
    console.error('Dashboard load error:', error);
  }
}

function updateStatCards(students, faculty, courses) {
  document.getElementById('totalStudents').textContent = students.length;
  document.getElementById('totalFaculty').textContent = faculty.length;
  document.getElementById('totalCourses').textContent = courses.length;
}

function renderOverviewChart(students, faculty, courses) {
  const ctx = document.getElementById('overviewChart');

  if (overviewChartInstance) overviewChartInstance.destroy();

  overviewChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Students', 'Faculty', 'Courses'],
      datasets: [
        {
          label: 'System Count',
          data: [students.length, faculty.length, courses.length],
          backgroundColor: ['#60a5fa', '#34d399', '#a78bfa'],
          borderRadius: 10
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0
          }
        }
      }
    }
  });
}

function renderStatusChart(students) {
  const ctx = document.getElementById('statusChart');

  const regular = students.filter(s => s.status === 'Regular').length;
  const irregular = students.filter(s => s.status === 'Irregular').length;

  if (statusChartInstance) statusChartInstance.destroy();

  statusChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Regular', 'Irregular'],
      datasets: [
        {
          data: [regular, irregular],
          backgroundColor: ['#22c55e', '#f59e0b'],
          hoverOffset: 8
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom'
        }
      }
    }
  });
}

function renderCourseEnrollmentChart(courses) {
  const ctx = document.getElementById('courseEnrollmentChart');

  const labels = courses.map(course => course.courseCode);
  const values = courses.map(course => course.students.length);

  if (courseEnrollmentChartInstance) courseEnrollmentChartInstance.destroy();

  courseEnrollmentChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Enrolled Students',
          data: values,
          backgroundColor: '#3b82f6',
          borderRadius: 10
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: true
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0
          }
        }
      }
    }
  });
}

function updateSummary(students, faculty, courses) {
  const regular = students.filter(s => s.status === 'Regular').length;
  const irregular = students.filter(s => s.status === 'Irregular').length;
  const facultyAssigned = faculty.filter(f => f.courseName && f.courseName.trim() !== '').length;

  let topCourse = '-';
  if (courses.length > 0) {
    const mostEnrolled = [...courses].sort((a, b) => b.students.length - a.students.length)[0];
    topCourse = `${mostEnrolled.courseCode} (${mostEnrolled.students.length})`;
  }

  document.getElementById('regularCount').textContent = regular;
  document.getElementById('irregularCount').textContent = irregular;
  document.getElementById('facultyAssigned').textContent = facultyAssigned;
  document.getElementById('topCourse').textContent = topCourse;
}

function renderGraph(graph) {
  const container = document.getElementById('graphNetwork');
  if (!container) return;

  try {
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

loadDashboard();