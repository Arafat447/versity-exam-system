<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Department;
use App\Models\Exam;
use App\Models\Question;
use App\Models\QuestionOption;
use App\Models\Role;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $adminRole = Role::where('name', 'admin')->first();
        $teacherRole = Role::where('name', 'teacher')->first();
        $studentRole = Role::where('name', 'student')->first();

        // 1. Admin User
        User::firstOrCreate(
            ['email' => 'admin@versity.edu'],
            [
                'name' => 'System Admin',
                'password' => Hash::make('password123'),
                'role_id' => $adminRole->id,
                'is_active' => true,
            ]
        );

        // 2. Departments
        $cse = Department::firstOrCreate(
            ['code' => 'CSE'],
            ['name' => 'Computer Science & Engineering', 'description' => 'Department of CSE']
        );
        $eee = Department::firstOrCreate(
            ['code' => 'EEE'],
            ['name' => 'Electrical & Electronic Engineering', 'description' => 'Department of EEE']
        );
        $bba = Department::firstOrCreate(
            ['code' => 'BBA'],
            ['name' => 'Business Administration', 'description' => 'Department of BBA']
        );

        // 3. Teachers
        $teacherUser1 = User::firstOrCreate(
            ['email' => 'teacher@versity.edu'],
            [
                'name' => 'Dr. John Smith',
                'password' => Hash::make('password123'),
                'role_id' => $teacherRole->id,
                'is_active' => true,
            ]
        );
        $teacher1 = Teacher::firstOrCreate(
            ['user_id' => $teacherUser1->id],
            [
                'department_id' => $cse->id,
                'employee_id' => 'FAC-CSE-001',
                'designation' => 'Associate Professor',
            ]
        );

        $teacherUser2 = User::firstOrCreate(
            ['email' => 'sarah.teacher@versity.edu'],
            [
                'name' => 'Prof. Sarah Jenkins',
                'password' => Hash::make('password123'),
                'role_id' => $teacherRole->id,
                'is_active' => true,
            ]
        );
        $teacher2 = Teacher::firstOrCreate(
            ['user_id' => $teacherUser2->id],
            [
                'department_id' => $eee->id,
                'employee_id' => 'FAC-EEE-002',
                'designation' => 'Professor',
            ]
        );

        // 4. Students
        $studentUser1 = User::firstOrCreate(
            ['email' => 'student@versity.edu'],
            [
                'name' => 'Alex Johnson',
                'password' => Hash::make('password123'),
                'role_id' => $studentRole->id,
                'is_active' => true,
            ]
        );
        $student1 = Student::firstOrCreate(
            ['user_id' => $studentUser1->id],
            [
                'department_id' => $cse->id,
                'student_id' => 'CSE-2024-001',
                'batch' => '2024',
                'semester' => '4th',
            ]
        );

        $studentUser2 = User::firstOrCreate(
            ['email' => 'maria.student@versity.edu'],
            [
                'name' => 'Maria Davis',
                'password' => Hash::make('password123'),
                'role_id' => $studentRole->id,
                'is_active' => true,
            ]
        );
        $student2 = Student::firstOrCreate(
            ['user_id' => $studentUser2->id],
            [
                'department_id' => $cse->id,
                'student_id' => 'CSE-2024-002',
                'batch' => '2024',
                'semester' => '4th',
            ]
        );

        // 5. Courses
        $course1 = Course::firstOrCreate(
            ['code' => 'CSE2205'],
            [
                'department_id' => $cse->id,
                'teacher_id' => $teacher1->id,
                'name' => 'Database Management Systems',
                'credit_hours' => 3.0,
                'semester' => '4th',
            ]
        );

        $course2 = Course::firstOrCreate(
            ['code' => 'CSE3101'],
            [
                'department_id' => $cse->id,
                'teacher_id' => $teacher1->id,
                'name' => 'Data Structures & Algorithms',
                'credit_hours' => 3.0,
                'semester' => '3rd',
            ]
        );

        $course3 = Course::firstOrCreate(
            ['code' => 'EEE2101'],
            [
                'department_id' => $eee->id,
                'teacher_id' => $teacher2->id,
                'name' => 'Analog Electronics',
                'credit_hours' => 3.0,
                'semester' => '2nd',
            ]
        );

        // 6. Sample Exam
        $exam = Exam::firstOrCreate(
            ['title' => 'Database Systems Midterm Examination'],
            [
                'course_id' => $course1->id,
                'created_by' => $teacherUser1->id,
                'type' => 'midterm',
                'total_marks' => 30,
                'pass_marks' => 12,
                'duration_minutes' => 45,
                'scheduled_at' => Carbon::now()->addHours(2),
                'status' => 'published',
            ]
        );

        // 7. Questions
        // Q1: MCQ
        if ($exam->questions()->count() === 0) {
            $q1 = Question::create([
                'exam_id' => $exam->id,
                'question_text' => 'What does the SQL acronym stand for?',
                'type' => 'mcq',
                'marks' => 5.0,
                'difficulty' => 'easy',
                'order' => 1,
            ]);
            QuestionOption::create(['question_id' => $q1->id, 'option_text' => 'Structured Query Language', 'is_correct' => true]);
            QuestionOption::create(['question_id' => $q1->id, 'option_text' => 'Strong Question List', 'is_correct' => false]);
            QuestionOption::create(['question_id' => $q1->id, 'option_text' => 'Sequential Query Logic', 'is_correct' => false]);
            QuestionOption::create(['question_id' => $q1->id, 'option_text' => 'Server Quality Level', 'is_correct' => false]);

            // Q2: MCQ
            $q2 = Question::create([
                'exam_id' => $exam->id,
                'question_text' => 'Which normal form eliminates transitive functional dependencies?',
                'type' => 'mcq',
                'marks' => 5.0,
                'difficulty' => 'medium',
                'order' => 2,
            ]);
            QuestionOption::create(['question_id' => $q2->id, 'option_text' => 'First Normal Form (1NF)', 'is_correct' => false]);
            QuestionOption::create(['question_id' => $q2->id, 'option_text' => 'Second Normal Form (2NF)', 'is_correct' => false]);
            QuestionOption::create(['question_id' => $q2->id, 'option_text' => 'Third Normal Form (3NF)', 'is_correct' => true]);
            QuestionOption::create(['question_id' => $q2->id, 'option_text' => 'Boyce-Codd Normal Form (BCNF)', 'is_correct' => false]);

            // Q3: True / False
            $q3 = Question::create([
                'exam_id' => $exam->id,
                'question_text' => 'A PRIMARY KEY column in a relational table can accept NULL values.',
                'type' => 'true_false',
                'marks' => 5.0,
                'difficulty' => 'easy',
                'order' => 3,
            ]);
            QuestionOption::create(['question_id' => $q3->id, 'option_text' => 'True', 'is_correct' => false]);
            QuestionOption::create(['question_id' => $q3->id, 'option_text' => 'False', 'is_correct' => true]);

            // Q4: Written
            Question::create([
                'exam_id' => $exam->id,
                'question_text' => 'Explain the ACID properties (Atomicity, Consistency, Isolation, Durability) in database transaction management with an example.',
                'type' => 'written',
                'marks' => 15.0,
                'difficulty' => 'hard',
                'order' => 4,
            ]);
        }
    }
}
