import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { plainToClass } from 'class-transformer';
import { Observable, map } from 'rxjs';
import {
    TrainingSessionsRequest,
    TrainingSessions,
    DrillRequest,
    Drill,
    SafetyCommitteeRequest,
    SafetyCommittee,
    ParticipantsWithoutCertificateRequest,
    ParticipantWithoutCertificate,
    CertificationsWithoutTrainingRequest,
    CertificationWithoutTraining,
    DataExceptionReportRequest,
    DataExceptionReport,
    TrainingExceptionReportRequest,
    TrainingExceptionReport,
} from '../models/report';
import { NzTableData } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';

@Injectable()
export class ReportService {
    constructor(private httpClientService: HttpClient) {}

    trainingSessions(request: TrainingSessionsRequest): Observable<NzTableData<TrainingSessions>> {
        return this.httpClientService
            .post<NzTableData<TrainingSessions>>(urls.ReportUrls.trainingSessions, request)
            .pipe(map(datas => NzTableData.parsePagedResponse(datas, value => plainToClass(TrainingSessions, value))));
    }

    trainingSessionsToXlsx(request: TrainingSessionsRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.trainingSessions}-xlsx`, request, { responseType: 'blob' });
    }

    drills(request: DrillRequest): Observable<NzTableData<Drill>> {
        return this.httpClientService
            .post<NzTableData<Drill>>(urls.ReportUrls.drills, request)
            .pipe(map(datas => NzTableData.parsePagedResponse(datas, value => plainToClass(Drill, value))));
    }

    drillsToXlsx(request: DrillRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.drills}-xlsx`, request, { responseType: 'blob' });
    }

    safetyCommittee(request: SafetyCommitteeRequest): Observable<NzTableData<SafetyCommittee>> {
        return this.httpClientService
            .post<NzTableData<SafetyCommittee>>(urls.ReportUrls.safetyCommittee, request)
            .pipe(map(datas => NzTableData.parsePagedResponse(datas, value => plainToClass(SafetyCommittee, value))));
    }

    safetyCommitteeToXlsx(request: SafetyCommitteeRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.safetyCommittee}-xlsx`, request, { responseType: 'blob' });
    }

    participantsWithoutCertificate(request: ParticipantsWithoutCertificateRequest): Observable<NzTableData<ParticipantWithoutCertificate>> {
        return this.httpClientService
            .post<NzTableData<ParticipantWithoutCertificate>>(urls.ReportUrls.participantsWithoutCertificate, request)
            .pipe(map(datas => NzTableData.parsePagedResponse(datas, value => plainToClass(ParticipantWithoutCertificate, value))));
    }

    participantsWithoutCertificateToXlsx(request: ParticipantsWithoutCertificateRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.participantsWithoutCertificate}-xlsx`, request, { responseType: 'blob' });
    }

    certificationsWithoutTraining(request: CertificationsWithoutTrainingRequest): Observable<NzTableData<CertificationWithoutTraining>> {
        return this.httpClientService
            .post<NzTableData<CertificationWithoutTraining>>(urls.ReportUrls.certificationsWithoutTraining, request)
            .pipe(map(datas => NzTableData.parsePagedResponse(datas, value => plainToClass(CertificationWithoutTraining, value))));
    }

    certificationsWithoutTrainingToXlsx(request: CertificationsWithoutTrainingRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.certificationsWithoutTraining}-xlsx`, request, { responseType: 'blob' });
    }

    dataExceptionReport(request: DataExceptionReportRequest): Observable<NzTableData<DataExceptionReport>> {
        return this.httpClientService
            .post<NzTableData<DataExceptionReport>>(urls.ReportUrls.dataExceptionReport, request)
            .pipe(map(datas => NzTableData.parsePagedResponse(datas, value => plainToClass(DataExceptionReport, value))));
    }

    dataExceptionReportToXlsx(request: DataExceptionReportRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.dataExceptionReport}-xlsx`, request, { responseType: 'blob' });
    }

    dataExceptionReportToPdf(request: DataExceptionReportRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.dataExceptionReport}-pdf`, request, { responseType: 'blob' });
    }

    trainingExceptionReport(request: TrainingExceptionReportRequest): Observable<NzTableData<TrainingExceptionReport>> {
        return this.httpClientService
            .post<NzTableData<TrainingExceptionReport>>(urls.ReportUrls.trainingExceptionReport, request)
            .pipe(map(datas => NzTableData.parsePagedResponse(datas, value => plainToClass(TrainingExceptionReport, value))));
    }

    trainingExceptionReportToXlsx(request: TrainingExceptionReportRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.trainingExceptionReport}-xlsx`, request, { responseType: 'blob' });
    }

    trainingExceptionReportToPdf(request: TrainingExceptionReportRequest): Observable<any> {
        return this.httpClientService.post(`${urls.ReportUrls.trainingExceptionReport}-pdf`, request, { responseType: 'blob' });
    }
}
