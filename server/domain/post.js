import { ValidationError } from './errors.js';
import { lengthOf } from './text.js';

export class Post {
  /** category: διαδρομή φύλλου του δέντρου κατηγοριών, π.χ. "hobby/arts" */
  constructor({ id = null, authorId, category, title, content, createdAt = new Date() }) {
    this.id = id;
    this.authorId = authorId;
    this.category = category;
    this.title = title.trim();
    this.content = content.trim();
    this.createdAt = createdAt;

    const titleLength = lengthOf(this.title);
    if (titleLength < 5 || titleLength > 255) {
      throw new ValidationError('ο τίτλος πρέπει να έχει 5 έως 255 χαρακτήρες');
    }
    const contentLength = lengthOf(this.content);
    if (contentLength < 20 || contentLength > 1000) {
      throw new ValidationError('το περιεχόμενο πρέπει να έχει 20 έως 1000 χαρακτήρες');
    }
  }
}
