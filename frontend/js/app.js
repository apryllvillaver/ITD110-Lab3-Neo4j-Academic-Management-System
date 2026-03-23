const API_STUDENTS = 'http://localhost:5001/api/students';
const API_COURSES = 'http://localhost:5001/api/courses';

const studentForm = document.getElementById('studentForm');
const studentTableBody = document.getElementById('studentTableBody');
const formTitle = document.getElementById('formTitle');
const searchInput = document.getElementById('searchInput');
const coursePicker = document.getElementById('coursePicker');
const selectedCoursesContainer = document.getElementById('selectedCourses');

let allCourses = [];
let selectedCourseIds = [];

async function loadCoursesToPicker() {
  try {
    const res = await fetch(API_COURSES);
    const courses = await res.json();

    allCourses = Array.isArray(courses) ? courses : [];

    renderCoursePicker();
    renderSelectedCourses();

    if (allCourses.length === 0) {
      coursePicker.innerHTML = `<p class="empty-text">No courses available. Please add courses first.</p>`;
    }
  } catch (error) {
    console.error('Error loading courses:', error);
    coursePicker.innerHTML = `<p class="empty-text">Failed to load courses.</p>`;
  }
}

function renderCoursePicker() {
  coursePicker.innerHTML = '';

  allCourses.forEach((course, index) => {
    const isSelected = selectedCourseIds.includes(course.id);

    const pastelClasses = [
      'pastel-blue',
      'pastel-lavender',
      'pastel-mint',
      'pastel-peach'
    ];

    const colorClass = pastelClasses[index % pastelClasses.length];

    const button = document.createElement('button');
    button.type = 'button';
    button.className = `course-tag ${colorClass} ${isSelected ? 'selected' : ''}`;
    button.textContent = `${course.courseCode} - ${course.courseName}`;
    button.onclick = () => toggleCourse(course.id);

    coursePicker.appendChild(button);
  });
}

function renderSelectedCourses() {
  selectedCoursesContainer.innerHTML = '';

  if (selectedCourseIds.length === 0) {
    selectedCoursesContainer.innerHTML = `<span class="empty-selection">No courses selected yet.</span>`;
    return;
  }

  selectedCourseIds.forEach((courseId) => {
    const course = allCourses.find(c => c.id === courseId);
    if (!course) return;

    const chip = document.createElement('div');
    chip.className = 'selected-chip';
    chip.innerHTML = `
      <span>${course.courseCode} - ${course.courseName}</span>
      <button type="button" class="chip-remove" data-id="${course.id}">&times;</button>
    `;

    chip.querySelector('.chip-remove').onclick = () => removeCourse(course.id);
    selectedCoursesContainer.appendChild(chip);
  });
}

function toggleCourse(courseId) {
  if (selectedCourseIds.includes(courseId)) {
    selectedCourseIds = selectedCourseIds.filter(id => id !== courseId);
  } else {
    selectedCourseIds.push(courseId);
  }

  renderCoursePicker();
  renderSelectedCourses();
}

function removeCourse(courseId) {
  selectedCourseIds = selectedCourseIds.filter(id => id !== courseId);
  renderCoursePicker();
  renderSelectedCourses();
}

async function loadStudents() {
  try {
    const res = await fetch(API_STUDENTS);
    const students = await res.json();

    studentTableBody.innerHTML = '';

    if (!Array.isArray(students)) {
      studentTableBody.innerHTML = `<tr><td colspan="7" class="empty-text">Unable to load students.</td></tr>`;
      return;
    }

    const searchValue = searchInput.value.toLowerCase().trim();

    const filteredStudents = students.filter(student =>
      student.name.toLowerCase().includes(searchValue)
    );

    searchInput.placeholder = `🔍 Search (${students.length} students)`;

    filteredStudents.forEach(student => {
      const badgeClass = student.status === 'Regular' ? 'badge-active' : 'badge-irregular';
      const coursesHtml = student.courseNames && student.courseNames.length
        ? `<ul class="list-inline">${student.courseNames.map(course => `<li>${course}</li>`).join('')}</ul>`
        : '<span class="empty-text">No courses</span>';

      studentTableBody.innerHTML += `
        <tr>
          <td>${student.name}</td>
          <td>${student.email}</td>
          <td>${student.program || '-'}</td>
          <td>${student.yearLevel}</td>
          <td><span class="badge ${badgeClass}">${student.status}</span></td>
          <td>${coursesHtml}</td>
          <td>
            <button class="btn btn-edit" onclick='editStudent(${JSON.stringify(student)})'>Edit</button>
            <button class="btn btn-delete" onclick="deleteStudent('${student.id}')">Delete</button>
          </td>
        </tr>
      `;
    });

    if (filteredStudents.length === 0) {
      studentTableBody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-text">No matching students found.</td>
        </tr>
      `;
    }
  } catch (error) {
    console.error('Error loading students:', error);
    studentTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-text">Failed to load students.</td>
      </tr>
    `;
  }
}

studentForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = document.getElementById('studentId').value;

  if (selectedCourseIds.length === 0) {
    alert('Please select at least one course.');
    return;
  }

  const payload = {
    name: document.getElementById('name').value,
    email: document.getElementById('email').value,
    program: document.getElementById('program').value,
    yearLevel: document.getElementById('yearLevel').value,
    status: document.getElementById('status').value,
    courseIds: selectedCourseIds
  };

  const method = id ? 'PUT' : 'POST';
  const url = id ? `${API_STUDENTS}/${id}` : API_STUDENTS;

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

  resetForm();
  loadStudents();
});

function editStudent(student) {
  document.getElementById('studentId').value = student.id;
  document.getElementById('name').value = student.name;
  document.getElementById('email').value = student.email;
  document.getElementById('program').value = student.program || 'BS Information Technology';
  document.getElementById('yearLevel').value = student.yearLevel;
  document.getElementById('status').value = student.status;

  selectedCourseIds = student.courseIds ? [...student.courseIds] : [];
  renderCoursePicker();
  renderSelectedCourses();

  formTitle.textContent = 'Edit Student';
}

async function deleteStudent(id) {
  if (!confirm('Delete this student?')) return;

  await fetch(`${API_STUDENTS}/${id}`, { method: 'DELETE' });
  loadStudents();
}

function resetForm() {
  studentForm.reset();
  document.getElementById('studentId').value = '';
  selectedCourseIds = [];
  renderCoursePicker();
  renderSelectedCourses();
  formTitle.textContent = 'Add Student';
}

searchInput.addEventListener('input', loadStudents);

loadCoursesToPicker();
loadStudents();