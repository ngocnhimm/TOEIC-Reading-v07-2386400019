USE [TOEIC_2386400019];
GO

SELECT id, title, status,
       duration_minutes, total_questions,
       created_at
FROM dbo.exam
ORDER BY id;

SELECT 
    e.id AS exam_id,
    e.title,
    q.part_no,
    COUNT(q.id) AS total_questions
FROM dbo.exam e
JOIN dbo.question q
    ON e.id = q.exam_id
GROUP BY e.id, e.title, q.part_no
ORDER BY e.id, q.part_no;