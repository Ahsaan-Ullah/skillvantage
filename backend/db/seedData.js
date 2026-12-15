import { AVATAR_COLORS } from '../utils/constants.js';

const S = (n, name, email, university, department, bio, offered, desired) => ({
  id: `stu_${n}`, name, email, university, department, bio,
  avatarColor: AVATAR_COLORS[(n - 1) % AVATAR_COLORS.length],
  offeredSkills: offered.map(([name, category, level]) => ({ name, category, level })),
  desiredSkills: desired.map(([name, category]) => ({ name, category })),
});

export function buildSeed() {
  const students = [
    // The paper's scenario: Ayesha <-> Hamza are a perfect mutual match.
    S(1, 'Ayesha Khan', 'ayesha.khan@nust.edu.pk', 'NUST', 'Fine Arts & Design',
      'Designer who loves branding and posters. Want to start automating my workflow with code.',
      [['Graphic Designing', 'Design', 'Advanced'], ['Canva', 'Design', 'Expert']],
      [['Python Programming', 'Programming']]),
    S(2, 'Hamza Ali', 'hamza.ali@fast.edu.pk', 'FAST-NUCES Lahore', 'Computer Science',
      'Backend dev and Python enthusiast. I need better visuals for my side projects.',
      [['Python Programming', 'Programming', 'Advanced'], ['Git & GitHub', 'Programming', 'Intermediate']],
      [['Graphic Designing', 'Design']]),
    S(3, 'Fatima Zahra', 'fatima.zahra@lums.edu.pk', 'LUMS', 'Business Administration',
      'Marketing society lead, running campus campaigns.',
      [['Social Media Marketing', 'Marketing', 'Advanced'], ['Public Speaking', 'Business', 'Intermediate']],
      [['Video Editing', 'Video'], ['Canva', 'Design']]),
    S(4, 'Usman Tariq', 'usman.tariq@uet.edu.pk', 'UET Lahore', 'Electrical Engineering',
      'YouTuber on the side, edits tech reviews.',
      [['Video Editing', 'Video', 'Expert'], ['Premiere Pro', 'Video', 'Advanced']],
      [['Social Media Marketing', 'Marketing'], ['Web Development', 'Programming']]),
    S(5, 'Zainab Hussain', 'zainab.h@comsats.edu.pk', 'COMSATS Islamabad', 'Software Engineering',
      'Frontend dev who builds React apps for student societies.',
      [['Web Development', 'Programming', 'Advanced'], ['JavaScript', 'Programming', 'Advanced']],
      [['UI/UX Design', 'Design'], ['English Writing', 'Writing']]),
    S(6, 'Bilal Ahmed', 'bilal.ahmed@iba.edu.pk', 'IBA Karachi', 'Economics',
      'Content writer and debater.',
      [['English Writing', 'Writing', 'Expert'], ['Content Writing', 'Writing', 'Advanced']],
      [['Excel & Data Analysis', 'Business'], ['Python Programming', 'Programming']]),
    S(7, 'Maryam Siddiqui', 'maryam.s@ku.edu.pk', 'University of Karachi', 'Mass Communication',
      'Designer focused on apps and accessibility.',
      [['UI/UX Design', 'Design', 'Advanced'], ['Figma', 'Design', 'Advanced']],
      [['Web Development', 'Programming'], ['Chinese Language', 'Languages']]),
    S(8, 'Ali Raza', 'ali.raza@giki.edu.pk', 'GIKI', 'Computer Engineering',
      'Data nerd, loves spreadsheets and dashboards.',
      [['Excel & Data Analysis', 'Business', 'Expert'], ['SQL', 'Programming', 'Intermediate']],
      [['Guitar', 'Music'], ['English Writing', 'Writing']]),
    S(9, 'Hira Malik', 'hira.malik@pu.edu.pk', 'University of the Punjab', 'Music & Performing Arts',
      'Guitarist and vocalist in a campus band.',
      [['Guitar', 'Music', 'Advanced'], ['Singing', 'Music', 'Intermediate']],
      [['Graphic Designing', 'Design'], ['Video Editing', 'Video']]),
    S(10, 'Saad Qureshi', 'saad.q@nust.edu.pk', 'NUST', 'Business School',
      'Startup founder, pitching at every competition I can find.',
      [['Business Planning', 'Business', 'Advanced'], ['Public Speaking', 'Business', 'Advanced']],
      [['Python Programming', 'Programming'], ['Social Media Marketing', 'Marketing']]),
    S(11, 'Sana Javed', 'sana.javed@numl.edu.pk', 'NUML Islamabad', 'Modern Languages',
      'Studying Chinese and Turkish; I tutor Urdu to exchange students.',
      [['Chinese Language', 'Languages', 'Intermediate'], ['Turkish Language', 'Languages', 'Beginner']],
      [['UI/UX Design', 'Design'], ['Singing', 'Music']]),
    S(12, 'Omer Farooq', 'omer.farooq@aku.edu', 'Aga Khan University', 'Medicine',
      'Med student, photographer and amateur motion designer.',
      [['Motion Graphics', 'Video', 'Intermediate'], ['Photography', 'Design', 'Advanced']],
      [['Business Planning', 'Business'], ['Excel & Data Analysis', 'Business']]),
  ];

  const now = Date.now();
  const iso = (daysAgo) => new Date(now - daysAgo * 86400000).toISOString();
  const exchanges = [
    { id: 'ex_1', fromId: 'stu_3', toId: 'stu_4', offeredSkill: 'Social Media Marketing', requestedSkill: 'Video Editing',
      message: 'Hi Usman! I can help grow your channel if you teach me editing basics.', status: 'pending', aiPlan: null,
      createdAt: iso(1), updatedAt: iso(1) },
    { id: 'ex_2', fromId: 'stu_5', toId: 'stu_7', offeredSkill: 'Web Development', requestedSkill: 'UI/UX Design',
      message: 'Swap React for Figma? Two sessions a week works for me.', status: 'accepted', aiPlan: null,
      createdAt: iso(5), updatedAt: iso(4) },
    { id: 'ex_3', fromId: 'stu_8', toId: 'stu_9', offeredSkill: 'Excel & Data Analysis', requestedSkill: 'Guitar',
      message: 'Excel lessons in exchange for guitar lessons?', status: 'completed', aiPlan: null,
      createdAt: iso(20), updatedAt: iso(6) },
  ];
  return { students, exchanges };
}
