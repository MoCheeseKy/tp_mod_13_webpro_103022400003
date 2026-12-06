import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import type { Task } from './task.interface.js';

@Injectable()
export class TasksService {
  private readonly tasks: Task[] = [];
  private nextId = 1;

  findAll(userId: number): Task[] {
    return this.tasks.filter((task) => task.userId === userId);
  }

  findOne(id: number, userId: number): Task {
    const task = this.tasks.find(
      (item) => item.id === id && item.userId === userId,
    );

    if (!task) {
      throw new NotFoundException(`Task dengan id ${id} tidak ditemukan`);
    }

    return task;
  }

  create(dto: CreateTaskDto, userId: number): Task {
    const newTask: Task = {
      id: this.nextId++,
      title: dto.title,
      description: dto.description ?? '',
      priority: dto.priority,
      userId,
      createdAt: new Date().toISOString(),
    };

    this.tasks.push(newTask);
    return newTask;
  }

  update(id: number, dto: UpdateTaskDto, userId: number): Task {
    const task = this.findOne(id, userId);

    if (dto.title !== undefined) {
      task.title = dto.title;
    }

    if (dto.description !== undefined) {
      task.description = dto.description;
    }

    if (dto.priority !== undefined) {
      task.priority = dto.priority;
    }

    return task;
  }

  remove(id: number, userId: number): { deleted: boolean; id: number } {
    const index = this.tasks.findIndex(
      (item) => item.id === id && item.userId === userId,
    );

    if (index === -1) {
      throw new NotFoundException(`Task dengan id ${id} tidak ditemukan`);
    }

    this.tasks.splice(index, 1);
    return { deleted: true, id };
  }
}
