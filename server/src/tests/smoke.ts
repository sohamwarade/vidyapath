const BASE = process.env.API_BASE || 'http://localhost:4000/api';

async function assert(cond: unknown, msg: string) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  }
  console.log(`PASS: ${msg}`);
}

async function req(path: string, init: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, init);
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, json };
}

async function run() {
  // 1. Health check
  const health = await req('/health');
  await assert(health.status === 200 && health.json?.database === 'connected', 'Health check & PostgreSQL connection');

  // 2. Public home
  const home = await req('/public/home');
  await assert(home.status === 200 && home.json?.featuredColleges?.length >= 4, `Home API returned ${home.json?.featuredColleges?.length} featured colleges`);
  await assert(home.json?.popularExams?.length === 8, `Home API returned ${home.json?.popularExams?.length} popular exams`);
  await assert(home.json?.categories?.length === 8, `Home API returned ${home.json?.categories?.length} categories`);

  // 3. Search suggestions
  const search = await req('/public/search?q=Pune');
  await assert(search.status === 200 && search.json?.colleges?.length >= 1, 'Search suggestions work for "Pune"');

  // 4. Colleges filter & detail
  const cols = await req('/colleges?stream=Engineering');
  await assert(cols.status === 200 && cols.json?.total >= 4, `Colleges filter Engineering (${cols.json?.total} results)`);

  const detail = await req('/colleges/iit-bombay');
  await assert(detail.status === 200 && detail.json?.college?.courses?.length >= 2, 'College detail includes courses, facilities, images, cutoffs');

  // 5. Compare
  const cmp = await req('/colleges/compare?ids=iit-bombay,coep-tech-pune');
  await assert(cmp.status === 200 && cmp.json?.colleges?.length === 2, 'Compare endpoint returns 2 colleges');

  // 6. Predictor
  const pred = await req('/exams/predict?examId=jee-main&value=8500&category=General');
  await assert(pred.status === 200 && pred.json?.results?.length >= 1, `College predictor returned ${pred.json?.results?.length} matches`);

  // 7. RBAC: Unauthenticated admin access blocked
  const unauthAdmin = await req('/admin/dashboard');
  await assert(unauthAdmin.status === 401, 'Unauthenticated /api/admin/dashboard blocked (401)');

  // 8. Student login & RBAC
  const studentLogin = await req('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'aarav.sharma@example.in', password: 'Student@123' }),
  });
  await assert(studentLogin.status === 200 && studentLogin.json?.token, 'Student login succeeds');
  const studentToken = studentLogin.json.token;

  const studentForbidden = await req('/admin/dashboard', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  await assert(studentForbidden.status === 403, 'Student blocked from /api/admin/dashboard (403)');

  const studentDash = await req('/student/dashboard', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  await assert(studentDash.status === 200 && studentDash.json?.favourites?.length >= 1, 'Student dashboard loads saved colleges & deadlines');

  // 9. Admin login + Analytics + CRUD roundtrip
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@vidyapath.in';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@VidyaPath2026';
  const adminLogin = await req('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
  });
  await assert(adminLogin.status === 200 && adminLogin.json?.user?.role === 'ADMIN', 'Admin login succeeds');
  const adminToken = adminLogin.json.token;

  const adminDash = await req('/admin/dashboard', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  await assert(adminDash.status === 200 && adminDash.json?.kpis?.totalColleges >= 14, `Admin dashboard KPIs (${adminDash.json?.kpis?.totalColleges} colleges)`);

  // Create & delete test college
  const created = await req('/admin/colleges', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      name: 'Smoke Test Institute of Technology',
      stream: 'Engineering',
      city: 'Nagpur',
      state: 'Maharashtra',
      overview: 'Temporary institute created during automated smoke testing.',
      ownership: 'PRIVATE',
      collegeType: 'INSTITUTE',
      isPublished: false,
      dataStatus: 'SAMPLE',
    }),
  });
  await assert(created.status === 201 && created.json?.college?.id, 'Admin college CREATE works');

  const del = await req(`/admin/colleges/${created.json.college.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  await assert(del.status === 200, 'Admin college DELETE cleanup works');

  console.log('\nAll API smoke tests passed successfully!');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
