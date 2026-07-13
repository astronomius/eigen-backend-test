import { ICommentRepository } from '../ports/comment.repository.interface';
import { Comment } from '@domain/comment/comment.entity';

export interface EditCommentInput {
  commentId: string;
  userId: string;
  userRole: string;
  content: string;
}

export class EditCommentUseCase {
  constructor(private readonly commentRepository: ICommentRepository) {}

  async execute(input: EditCommentInput): Promise<Comment> {
    const comment = await this.commentRepository.findById(input.commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    // AC 3.1: Authorization check (only owner can edit)
    if (comment.userId !== input.userId) {
      throw new Error('Only the owner of the comment can edit it');
    }

    comment.updateContent(input.content);
    return await this.commentRepository.save(comment);
  }
}
