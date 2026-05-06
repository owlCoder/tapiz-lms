import { DataSource, Repository } from 'typeorm';
import { Result, Ok, Err } from '../../../core/Result';
import { FormQuestion } from '../../../Domain/models/FormQuestion';
import { StatusByCode, ErrorCode } from '../../../core/ErrorCode';
import { FormDetailDto } from '../../../Domain/dto/forms/FormDetailDto';
import { Form } from '../../../Domain/models/Form';
import { IFormPublicRepository } from '../../../Domain/repositories/form/IFormPublicRepository';

export class FormPublicRepository implements IFormPublicRepository {
  private formRepo: Repository<Form>;
  private questionRepo: Repository<FormQuestion>;

  constructor(dataSource: DataSource) {
    this.formRepo = dataSource.getRepository(Form);
    this.questionRepo = dataSource.getRepository(FormQuestion);
  }

  async findPublicByToken(token: string): Promise<Result<FormDetailDto | null>> {
    try {
      const form = await this.formRepo.findOne({
        where: { publicToken: token, isActive: true },
        relations: ['questions'],
        order: { questions: { position: 'ASC' } },
      });

      if (!form) return Ok(null);

      const now = new Date();
      if (form.openAt && now < form.openAt) return Ok(null);
      if (form.closeAt && now > form.closeAt) return Ok(null);

      const detail: FormDetailDto = {
        id: form.id,
        title: form.title,
        description: form.description,
        publicToken: form.publicToken,
        isActive: form.isActive,
        openAt: form.openAt,
        closeAt: form.closeAt,
        createdAt: form.createdAt,
        updatedAt: form.updatedAt,
        questions: form.questions.map(q => ({
          id: q.id,
          label: q.label,
          type: q.type,
          required: q.required,
          options: q.options ?? [],
          position: q.position,
        })),
      };

      return Ok(detail);
    } catch {
      return Err('Greška pri učitavanju forme', StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}