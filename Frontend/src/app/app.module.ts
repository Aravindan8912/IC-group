import { APP_INITIALIZER, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NZ_DATE_LOCALE, NZ_I18N } from 'ng-zorro-antd/i18n';
import { en_US } from 'ng-zorro-antd/i18n';
import { HashLocationStrategy, LocationStrategy, registerLocaleData } from '@angular/common';
import en from '@angular/common/locales/en';
import { FormsModule } from '@angular/forms';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { NgxsModule } from '@ngxs/store';
import { NgxsReduxDevtoolsPluginModule } from '@ngxs/devtools-plugin';
import { NgxsStoragePluginModule } from '@ngxs/storage-plugin';
import { AuthState } from './auth/auth.state';
import { WindowState } from './window.state';
import { AuthService } from './auth/auth.service';
import { GlobalHttpInterceptorService } from './utilities/global-http-interceptor.service';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { CommonState } from './shared/services/common.state';
import { ChatState } from './events/chat/chat.state';
import { enUS } from 'date-fns/locale';
import { MarkdownModule } from 'ngx-markdown';
import { QuillModule } from 'ngx-quill';
import { SearchesState } from './shared/states/search.state';
import { ScrollPositionState } from './shared/states/scroll-position.state';

registerLocaleData(en);

export const appInit = (authService: AuthService) => {
    return () => authService.init();
};

@NgModule({
    declarations: [AppComponent],
    imports: [
        BrowserModule,
        AppRoutingModule,
        FormsModule,
        HttpClientModule,
        BrowserAnimationsModule,
        NzNotificationModule,
        MarkdownModule.forRoot(),
        QuillModule.forRoot(),
        NgxsModule.forRoot([WindowState, CommonState, AuthState, ChatState, SearchesState, ScrollPositionState]),
        NgxsReduxDevtoolsPluginModule.forRoot(),
        NgxsStoragePluginModule.forRoot({
            key: [SearchesState, ScrollPositionState],
            storage: 1, // SessionStorageEngine
        }),
    ],
    providers: [
        { provide: NZ_I18N, useValue: en_US },
        // Set the value of NZ_DATE_LOCALE in the application root module to activate date-fns mode
        { provide: NZ_DATE_LOCALE, useValue: enUS },
        { provide: LocationStrategy, useClass: HashLocationStrategy },
        {
            provide: HTTP_INTERCEPTORS,
            useClass: GlobalHttpInterceptorService,
            multi: true,
        },
        {
            provide: APP_INITIALIZER,
            useFactory: appInit,
            multi: true,
            deps: [AuthService],
        },
    ],
    bootstrap: [AppComponent],
})
export class AppModule {}
