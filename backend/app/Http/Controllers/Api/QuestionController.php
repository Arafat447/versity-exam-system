<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Exam;
use App\Models\Question;
use App\Models\QuestionOption;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuestionController extends Controller
{
    public function index(Exam $exam): JsonResponse
    {
        $questions = $exam->questions()->with('options')->orderBy('order', 'asc')->get();

        return response()->json($questions);
    }

    public function store(Request $request, Exam $exam): JsonResponse
    {
        $validated = $request->validate([
            'question_text' => 'required|string',
            'type' => 'required|in:mcq,true_false,written',
            'marks' => 'required|numeric|min:0.5',
            'difficulty' => 'required|in:easy,medium,hard',
            'order' => 'nullable|integer',
            'options' => 'required_if:type,mcq,true_false|array',
            'options.*.option_text' => 'required_if:type,mcq,true_false|string',
            'options.*.is_correct' => 'required_if:type,mcq,true_false|boolean',
        ]);

        $question = DB::transaction(function () use ($validated, $exam) {
            $question = Question::create([
                'exam_id' => $exam->id,
                'question_text' => $validated['question_text'],
                'type' => $validated['type'],
                'marks' => $validated['marks'],
                'difficulty' => $validated['difficulty'],
                'order' => $validated['order'] ?? ($exam->questions()->count() + 1),
            ]);

            if (in_array($validated['type'], ['mcq', 'true_false']) && !empty($validated['options'])) {
                foreach ($validated['options'] as $opt) {
                    QuestionOption::create([
                        'question_id' => $question->id,
                        'option_text' => $opt['option_text'],
                        'is_correct' => (bool) ($opt['is_correct'] ?? false),
                    ]);
                }
            }

            return $question;
        });

        $question->load('options');

        return response()->json($question, 201);
    }

    public function update(Request $request, Question $question): JsonResponse
    {
        $validated = $request->validate([
            'question_text' => 'sometimes|string',
            'type' => 'sometimes|in:mcq,true_false,written',
            'marks' => 'sometimes|numeric|min:0.5',
            'difficulty' => 'sometimes|in:easy,medium,hard',
            'order' => 'nullable|integer',
            'options' => 'nullable|array',
            'options.*.option_text' => 'required_with:options|string',
            'options.*.is_correct' => 'required_with:options|boolean',
        ]);

        DB::transaction(function () use ($validated, $question) {
            $questionUpdates = [];
            if (isset($validated['question_text'])) $questionUpdates['question_text'] = $validated['question_text'];
            if (isset($validated['type'])) $questionUpdates['type'] = $validated['type'];
            if (isset($validated['marks'])) $questionUpdates['marks'] = $validated['marks'];
            if (isset($validated['difficulty'])) $questionUpdates['difficulty'] = $validated['difficulty'];
            if (isset($validated['order'])) $questionUpdates['order'] = $validated['order'];

            if (!empty($questionUpdates)) {
                $question->update($questionUpdates);
            }

            if (isset($validated['options']) && is_array($validated['options'])) {
                $question->options()->delete();
                foreach ($validated['options'] as $opt) {
                    QuestionOption::create([
                        'question_id' => $question->id,
                        'option_text' => $opt['option_text'],
                        'is_correct' => (bool) ($opt['is_correct'] ?? false),
                    ]);
                }
            }
        });

        return response()->json($question->fresh('options'));
    }

    public function destroy(Question $question): JsonResponse
    {
        $question->delete();

        return response()->json(['message' => 'Question deleted successfully']);
    }
}
