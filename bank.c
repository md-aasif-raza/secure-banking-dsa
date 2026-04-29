#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct Tx { char d[100]; struct Tx* n; } Tx;
typedef struct U { char u[50], p[50], nm[50]; double b; Tx* t; struct U* n; } U;
U* head = NULL;

void load() {
    FILE *f = fopen("db.txt", "r");
    if(!f) return;
    char u[50], p[50], nm[50]; double b;
    while(fscanf(f, "%49s %49s %49s %lf", u, p, nm, &b)==4){
        U* n = malloc(sizeof(U)); strcpy(n->u,u); strcpy(n->p,p); strcpy(n->nm,nm); n->b=b; n->t=NULL; n->n=head; head=n;
        char tf[100]; sprintf(tf,"%s.txt",u);
        FILE *tfp = fopen(tf,"r");
        if(tfp){
            char l[100];
            while(fgets(l,100,tfp)){
                l[strcspn(l,"\n")]=0;
                Tx* tx = malloc(sizeof(Tx)); strcpy(tx->d,l); tx->n=n->t; n->t=tx;
            }
            fclose(tfp);
        }
    }
    fclose(f);
}

void save() {
    FILE *f = fopen("db.txt", "w");
    for(U* c=head; c; c=c->n){
        fprintf(f, "%s %s %s %lf\n", c->u, c->p, c->nm, c->b);
        char tf[100]; sprintf(tf,"%s.txt",c->u);
        FILE *tfp = fopen(tf,"w");
        for(Tx* t=c->t; t; t=t->n) fprintf(tfp, "%s\n", t->d);
        fclose(tfp);
    }
    fclose(f);
}

U* find(char* u) { for(U* c=head; c; c=c->n) if(!strcmp(c->u,u)) return c; return NULL; }
void add_tx(U* u, char* d) { Tx* t=malloc(sizeof(Tx)); strcpy(t->d,d); t->n=u->t; u->t=t; }

int main(int c, char** v) {
    if(c<2) return 1;
    load(); char* op=v[1];
    if(!strcmp(op,"reg") && c==5){
        if(find(v[2])){ printf("{\"s\":0,\"m\":\"Exists\"}\n"); return 0; }
        U* n=malloc(sizeof(U)); strcpy(n->u,v[2]); strcpy(n->p,v[3]); strcpy(n->nm,v[4]); n->b=0; n->t=NULL; n->n=head; head=n;
        printf("{\"s\":1}\n");
    }
    else if(!strcmp(op,"log") && c==4){
        U* u=find(v[2]);
        if(u && !strcmp(u->p,v[3])) printf("{\"s\":1,\"b\":%lf,\"nm\":\"%s\"}\n",u->b,u->nm);
        else printf("{\"s\":0}\n");
    }
    else if(!strcmp(op,"dep") && c==4){
        U* u=find(v[2]); double a=atof(v[3]);
        if(u && a>0){ u->b+=a; char m[100]; sprintf(m,"Deposit:%.2lf",a); add_tx(u,m); printf("{\"s\":1}\n"); }
        else printf("{\"s\":0}\n");
    }
    else if(!strcmp(op,"wit") && c==4){
        U* u=find(v[2]); double a=atof(v[3]);
        if(u && a>0 && u->b>=a){ u->b-=a; char m[100]; sprintf(m,"Withdraw:%.2lf",a); add_tx(u,m); printf("{\"s\":1}\n"); }
        else printf("{\"s\":0}\n");
    }
    else if(!strcmp(op,"tra") && c==5){
        U* f=find(v[2]); U* t=find(v[3]); double a=atof(v[4]);
        if(f && t && a>0 && f->b>=a){
            f->b-=a; t->b+=a; char m[100];
            sprintf(m,"TransferTo_%s:%.2lf",t->u,a); add_tx(f,m);
            sprintf(m,"TransferFrom_%s:%.2lf",f->u,a); add_tx(t,m);
            printf("{\"s\":1}\n");
        } else printf("{\"s\":0}\n");
    }
    else if(!strcmp(op,"upd") && c==5){
        U* u=find(v[2]);
        if(u){ strcpy(u->p,v[3]); strcpy(u->nm,v[4]); printf("{\"s\":1}\n"); }
        else printf("{\"s\":0}\n");
    }
    else if(!strcmp(op,"his") && c==3){
        U* u=find(v[2]);
        if(u){
            printf("{\"s\":1,\"tx\":[");
            int f=1; for(Tx* t=u->t; t; t=t->n){ if(!f)printf(","); printf("\"%s\"",t->d); f=0; }
            printf("]}\n");
        } else printf("{\"s\":0}\n");
    }
    save(); return 0;
}
