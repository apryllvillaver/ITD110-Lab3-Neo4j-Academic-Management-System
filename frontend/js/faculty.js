const API_FACULTY = 'http://localhost:5001/api/faculty';
const FACULTY_COURSES = 'http://localhost:5001/api/courses';

const facultyForm = document.getElementById('facultyForm');
const facultyTableBody = document.getElementById('facultyTableBody');
const facultyCourseSelect = document.getElementById('facultyCourseId');
const facultyFormTitle = document.getElementById('facultyFormTitle');

async function loadFacultyCourses() {
  const res = await fetch(FACULTY_COURSES);
  const courses = await res.json();

  facultyCourseSelect.innerHTML = '<option value="">Select Course</option>';
  courses.forEach(course => {
    facultyCourseSelect.innerHTML += `
      <option value="${course.id}">${course.courseCode} - ${course.courseName}</option>
    `;
  });
}

async function loadFaculty() {
  const res = await fetch(API_FACULTY);
  const faculty = await res.json();

  facultyTableBody.innerHTML = '';

  faculty.forEach(item => {
    facultyTableBody.innerHTML += `
      <tr>
        <td>${item.name}</td>
        <td>${item.email}</td>
        <td>${item.department}</td>
        <td>${item.courseName || '-'}</td>
        <td>
          <button class="btn btn-edit" onclick='editFaculty(${JSON.stringify(item)})'>Edit</button>
          <button class="btn btn-delete" onclick="deleteFaculty('${item.id}')">Delete</button>
        </td>
      </tr>
    `;
  });

  if (faculty.length === 0) {
    facultyTableBody.innerHTML = `<tr><td colspan="5" class="empty-text">No faculty found.</td></tr>`;
  }
}

facultyForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = document.getElementById('facultyId').value;
  const payload = {
    name: document.getElementById('facultyName').value,
    email: document.getElementById('facultyEmail').value,
    department: document.getElementById('department').value,
    courseId: document.getElementById('facultyCourseId').value
  };

  const method = id ? 'PUT' : 'POST';
  const url = id ? `${API_FACULTY}/${id}` : API_FACULTY;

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

  resetFacultyForm();
  loadFaculty();
});

function editFaculty(item) {
  document.getElementById('facultyId').value = item.id;
  document.getElementById('facultyName').value = item.name;
  document.getElementById('facultyEmail').value = item.email;
  document.getElementById('department').value = item.department;
  document.getElementById('facultyCourseId').value = item.courseId;
  facultyFormTitle.textContent = 'Edit Faculty';
}

async function deleteFaculty(id) {
  if (!confirm('Delete this faculty member?')) return;

  await fetch(`${API_FACULTY}/${id}`, { method: 'DELETE' });
  loadFaculty();
}

function resetFacultyForm() {
  facultyForm.reset();
  document.getElementById('facultyId').value = '';
  facultyFormTitle.textContent = 'Add Faculty';
}

loadFacultyCourses();
loadFaculty();