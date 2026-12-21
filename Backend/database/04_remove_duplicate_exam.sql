USE [TOEIC_2386400019];
GO

SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET QUOTED_IDENTIFIER ON;
SET NUMERIC_ROUNDABORT OFF;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @exam_id INT = 2;

    -- Kiểm tra đúng database
    IF DB_NAME() <> 'TOEIC_2386400019'
        THROW 50001, N'Sai database!', 1;

    -- Kiểm tra đề cần giữ vẫn đầy đủ
    IF NOT EXISTS (
        SELECT 1 FROM dbo.exam
        WHERE id = 1 AND title = N'Reading v07'
    ) OR (
        SELECT COUNT(*) FROM dbo.question WHERE exam_id = 1
    ) <> 100
        THROW 50002, N'De ID 1 khong hop le!', 1;

    -- Chỉ xóa đề nháp ID 2
    IF NOT EXISTS (
        SELECT 1 FROM dbo.exam WITH (UPDLOCK, HOLDLOCK)
        WHERE id = @exam_id
          AND title = N'Reading v07'
          AND status = 'DRAFT'
    )
        THROW 50003, N'Khong tim thay de nhap can xoa!', 1;

    -- Không xóa nếu đề đã có lượt thi
    IF EXISTS (
        SELECT 1 FROM dbo.attempt
        WHERE exam_id = @exam_id
    )
        THROW 50004, N'De thi da co luot thi!', 1;

    -- 1. Xóa lựa chọn đáp án
    DELETE a
    FROM dbo.answer_option a
    JOIN dbo.question q ON a.question_id = q.id
    WHERE q.exam_id = @exam_id;

    -- 2. Xóa câu hỏi
    DELETE FROM dbo.question
    WHERE exam_id = @exam_id;

    -- 3. Xóa nội dung và hình ảnh bài đọc
    DELETE pc
    FROM dbo.passage_content pc
    JOIN dbo.passage p ON pc.passage_id = p.id
    WHERE p.exam_id = @exam_id;

    -- 4. Xóa nhóm bài đọc
    DELETE FROM dbo.passage
    WHERE exam_id = @exam_id;

    -- 5. Xóa các Part
    DELETE FROM dbo.exam_part
    WHERE exam_id = @exam_id;

    -- 6. Xóa đề thi trùng
    DELETE FROM dbo.exam
    WHERE id = @exam_id;

    COMMIT TRANSACTION;

    SELECT N'Xoa de thi trung thanh cong!' AS result;

END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    THROW;
END CATCH;
GO

-- Kiểm tra đề thi còn lại
SELECT id, title, status,
       duration_minutes, total_questions
FROM dbo.exam;