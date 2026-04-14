
export interface IAccessHelper {
    checkAccess(assistantId: number, subjectId: number): Promise<boolean>;
}
