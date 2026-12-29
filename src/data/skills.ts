interface SkillGroup {
  title: string;
  color: string;
  skills: string[];
}

export const skillGroups: SkillGroup[] = [
  { title: 'Programming Languages', color: '#9dbcf5', skills: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'HTML5', 'CSS3', 'C#', 'Kotlin', 'Swift'] },
  { title: 'Frameworks & Libraries', color: '#6f9be8', skills: ['React', '.NET', 'Node.js', 'Express.js', 'Spring Boot', 'Angular', 'Flask'] },
  { title: 'Database Management', color: '#6fd0d6', skills: ['SQL', 'PostgreSQL', 'MongoDB'] },
  { title: 'Software Development', color: '#a9a6f0', skills: ['RESTful APIs', 'OOP', 'Data Structures', 'Agile/Scrum', 'Unit Testing', 'TDD', 'API Development'] },
  { title: 'Cloud Platforms', color: '#c3cede', skills: ['AWS', 'Azure'] },
  { title: 'Tools', color: '#8496b3', skills: ['CI/CD', 'JIRA', 'Office', 'Jenkins', 'Linux', 'Docker', 'Kubernetes', 'Git'] },
];
