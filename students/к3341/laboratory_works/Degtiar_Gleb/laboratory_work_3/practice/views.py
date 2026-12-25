from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Warrior, Profession
from .serializers import WarriorSerializer, ProfessionSerializer, SkillSerializer


class WithProfession(WarriorSerializer):
    profession = ProfessionSerializer(read_only=True)


class WithSkills(WarriorSerializer):
    skills = SkillSerializer(many=True, read_only=True)


class FullWarrior(WithProfession, WithSkills):
    pass


class WarriorViewSet(viewsets.ModelViewSet):
    queryset = Warrior.objects.select_related("profession").prefetch_related("skills")
    serializer_class = WarriorSerializer

    def get_serializer_class(self):
        return FullWarrior if self.action == "retrieve" else WarriorSerializer

    @action(detail=False)
    def professions(self, request):
        return Response(WithProfession(self.get_queryset(), many=True).data)

    @action(detail=False)
    def skills(self, request):
        return Response(WithSkills(self.get_queryset(), many=True).data)

    @action(detail=False)
    def choices(self, request):
        professions = Profession.objects.order_by("name", "pk")
        return Response(ProfessionSerializer(professions, many=True).data)
