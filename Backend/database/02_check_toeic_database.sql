-- Read-only verification. Safe to rerun.
USE [TOEIC_2386400019];
GO
SELECT DB_NAME() AS current_database, @@VERSION AS sql_server_version;
SELECT name AS database_name FROM sys.databases
WHERE name IN ('TOEIC_2386400019','Bank_Bac','Bank_MB');

SELECT t.name AS table_name, SUM(p.rows) AS record_count
FROM sys.tables t JOIN sys.partitions p ON t.object_id = p.object_id
WHERE t.schema_id = SCHEMA_ID('dbo') AND p.index_id IN (0,1)
  AND t.name IN ('user','exam','exam_part','passage','passage_content',
                 'question','answer_option','attempt','attempt_question')
GROUP BY t.name ORDER BY t.name;

SELECT fk.name AS foreign_key, OBJECT_NAME(fk.parent_object_id) AS child_table,
       OBJECT_NAME(fk.referenced_object_id) AS parent_table
FROM sys.foreign_keys fk ORDER BY child_table, foreign_key;

-- Check imported question totals by part (empty before Phase 03).
SELECT e.title, ep.part_no, COUNT(q.id) AS number_of_questions
FROM dbo.exam e JOIN dbo.exam_part ep ON e.id = ep.exam_id
LEFT JOIN dbo.question q ON q.exam_id = ep.exam_id AND q.part_no = ep.part_no
GROUP BY e.title, ep.part_no ORDER BY e.title, ep.part_no;

-- Any row returned here indicates an invalid question after import.
SELECT q.id, q.question_no, COUNT(o.option_label) AS options,
       SUM(CASE WHEN o.is_correct = 1 THEN 1 ELSE 0 END) AS correct_options
FROM dbo.question q LEFT JOIN dbo.answer_option o ON q.id = o.question_id
GROUP BY q.id,q.question_no
HAVING COUNT(o.option_label) <> 4 OR SUM(CASE WHEN o.is_correct = 1 THEN 1 ELSE 0 END) <> 1;

-- After publication: list available exams.
SELECT id, title, duration_minutes, total_questions FROM dbo.exam WHERE status='PUBLISHED';

-- Teacher statistics (submitted attempts only, percent correct; skipped count as zero).
SELECT e.id,e.title,COUNT(a.id) AS attempts,
       CAST(AVG(100.0 * a.correct_count / NULLIF(a.total_questions,0)) AS DECIMAL(5,2)) AS avg_percent
FROM dbo.exam e LEFT JOIN dbo.attempt a
  ON a.exam_id = e.id AND a.status IN ('SUBMITTED','AUTO_SUBMITTED')
GROUP BY e.id,e.title;

-- Top 10 incorrectly answered questions in one exam; skipped excluded.
DECLARE @exam_id INT = 1; -- Change to actual id after import
SELECT TOP (10) q.question_no, q.question_text, COUNT(*) AS incorrect_count
FROM dbo.attempt_question aq
JOIN dbo.attempt a ON a.id = aq.attempt_id AND a.exam_id = aq.exam_id
JOIN dbo.question q ON q.id = aq.question_id AND q.exam_id = aq.exam_id
WHERE aq.exam_id = @exam_id
  AND a.status IN ('SUBMITTED','AUTO_SUBMITTED')
  AND aq.is_correct = 0 AND aq.selected_option_label IS NOT NULL
GROUP BY q.question_no,q.question_text
ORDER BY incorrect_count DESC,q.question_no;
GO
