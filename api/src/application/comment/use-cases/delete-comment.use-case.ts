import { ICommentRepository } from '../ports/comment.repository.interface';

export interface DeleteCommentInput {
  commentId: string;
  userId: string;
  userRole: string;
}

export class DeleteCommentUseCase {
  constructor(private readonly commentRepository: ICommentRepository) {}

  async execute(input: DeleteCommentInput): Promise<void> {
    const comment = await this.commentRepository.findById(input.commentId);
    if (!comment) {
      throw new Error('Comment not found');
    }

    // AC 4.1 & 5.1: Only the comment owner or an admin can delete
    const isOwner = comment.userId === input.userId;
    const isAdmin = input.userRole === 'ADMIN';

    if (!isOwner && !isAdmin) {
      throw new Error('Only the owner or an admin can delete this comment');
    }

    await this.commentRepository.delete(input.commentId);
  }
}
